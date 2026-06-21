import { Injectable, inject, signal, computed, Signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { TmdbService } from './tmdb.service';
import { TMDB_CONFIG } from '../config/tmdb.config';
import {
  MediaCategory,
  MediaItem,
  TmdbMediaRaw,
  TmdbDetailsRaw,
  inferCategoryFromRaw,
} from '../models/media.model';
import { Genre, TmdbGenreRaw } from '../models/genre.model';
import { Episode, Season, TmdbEpisodeRaw, TmdbSeasonRaw, TmdbSeasonDetailRaw } from '../models/season-episode.model';
import { PagedResult, TmdbPagedResponseRaw } from '../models/api-response.model';
import { buildImageUrl } from '../utils/image-url.util';

// ─────────────────────────────────────────────────────────────────────────────
// Internal cache key type
// ─────────────────────────────────────────────────────────────────────────────

/** @internal */
type DetailsCacheKey = `${MediaCategory}-${number}`;

// ─────────────────────────────────────────────────────────────────────────────
// MediaStoreService
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Stateful facade that wraps {@link TmdbService}.
 *
 * Responsibilities:
 * - All normalization: raw TMDB snake_case → clean camelCase {@link MediaItem}.
 * - In-memory caching: trending lists and per-item details cache.
 * - Angular Signals for reactive state consumed by components.
 * - Error handling: errors are captured into {@link error} signal; methods
 *   return resolved Promises so components never need try/catch.
 *
 * Components must inject ONLY this service, never {@link TmdbService} directly.
 */
@Injectable({ providedIn: 'root' })
export class MediaStoreService {
  private readonly tmdb = inject(TmdbService);
  private readonly config = inject(TMDB_CONFIG);

  // ── Loading / error signals ────────────────────────────────────────────────

  /** `true` while any async operation is in flight. */
  readonly isLoading = signal<boolean>(false);

  /** Holds the last error message; `null` when no error is present. */
  readonly error = signal<string | null>(null);

  // ── State signals ──────────────────────────────────────────────────────────

  private readonly _trending = signal<MediaItem[]>([]);
  private readonly _movies = signal<PagedResult<MediaItem> | null>(null);
  private readonly _tvSeries = signal<PagedResult<MediaItem> | null>(null);
  private readonly _anime = signal<PagedResult<MediaItem> | null>(null);
  private readonly _searchResults = signal<PagedResult<MediaItem> | null>(null);
  private readonly _currentDetail = signal<MediaItem | null>(null);

  // ── Public read-only signals ───────────────────────────────────────────────

  /** Trending items (movies + tv combined). */
  readonly trending: Signal<MediaItem[]> = this._trending.asReadonly();

  /** Paginated popular movies. */
  readonly movies: Signal<PagedResult<MediaItem> | null> = this._movies.asReadonly();

  /** Paginated popular TV series. */
  readonly tvSeries: Signal<PagedResult<MediaItem> | null> = this._tvSeries.asReadonly();

  /** Paginated anime (Animation genre + Japan origin). */
  readonly anime: Signal<PagedResult<MediaItem> | null> = this._anime.asReadonly();

  /** Most recent search results. */
  readonly searchResults: Signal<PagedResult<MediaItem> | null> = this._searchResults.asReadonly();

  /** Details for the currently viewed media item. */
  readonly currentDetail: Signal<MediaItem | null> = this._currentDetail.asReadonly();

  // ── Computed convenience signals ───────────────────────────────────────────

  /** Quick access to the trending items list. */
  readonly trendingMovies: Signal<MediaItem[]> = computed(() =>
    this._trending().filter(i => i.category === MediaCategory.Movie),
  );

  readonly trendingTv: Signal<MediaItem[]> = computed(() =>
    this._trending().filter(
      i => i.category === MediaCategory.TvSeries || i.category === MediaCategory.Anime,
    ),
  );

  // ── Detail cache (Map keyed by `${category}-${id}`) ───────────────────────

  private readonly detailsCache = new Map<DetailsCacheKey, MediaItem>();

  // ── Public API ─────────────────────────────────────────────────────────────

  /**
   * Fetches trending content for the given window and stores it in
   * the {@link trending} signal.
   */
  async loadTrending(window: 'day' | 'week'): Promise<void> {
    await this.run(async () => {
      const raw = await firstValueFrom(this.tmdb.getTrending(window));
      this._trending.set(
        raw.results
          .filter(r => r.media_type === 'movie' || r.media_type === 'tv')
          .map(r => this.normalizeListItem(r, inferCategoryFromRaw(r))),
      );
    });
  }

  /**
   * Loads popular movies (paginated) into the {@link movies} signal.
   * @param page - 1-indexed page number (defaults to 1).
   */
  async loadMovies(page?: number): Promise<void> {
    await this.run(async () => {
      const raw = await firstValueFrom(this.tmdb.getPopularMovies(page));
      this._movies.set(this.normalizePagedResult(raw, MediaCategory.Movie));
    });
  }

  /**
   * Loads popular TV series (paginated) into the {@link tvSeries} signal.
   * @param page - 1-indexed page number (defaults to 1).
   */
  async loadTvSeries(page?: number): Promise<void> {
    await this.run(async () => {
      const raw = await firstValueFrom(this.tmdb.getPopularTvSeries(page));
      this._tvSeries.set(this.normalizePagedResult(raw, MediaCategory.TvSeries));
    });
  }

  /**
   * Loads anime (Animation genre + Japan origin, paginated) into the
   * {@link anime} signal.
   * @param page - 1-indexed page number (defaults to 1).
   */
  async loadAnime(page?: number): Promise<void> {
    await this.run(async () => {
      const raw = await firstValueFrom(this.tmdb.getAnime(page));
      this._anime.set(this.normalizePagedResult(raw, MediaCategory.Anime));
    });
  }

  /**
   * Runs a multi-type search and stores results in the {@link searchResults}
   * signal. Person results from TMDB are filtered out automatically.
   */
  async search(query: string): Promise<void> {
    await this.run(async () => {
      const raw = await firstValueFrom(this.tmdb.searchMulti(query));
      const filtered: TmdbMediaRaw[] = raw.results.filter(
        r => r.media_type === 'movie' || r.media_type === 'tv',
      );
      const filteredPage: TmdbPagedResponseRaw<TmdbMediaRaw> = {
        ...raw,
        results: filtered,
      };
      this._searchResults.set(this.normalizePagedResult(filteredPage));
    });
  }

  /**
   * Loads full details for a media item.
   *
   * - Returns the cached {@link MediaItem} immediately on subsequent calls
   *   (cache key: `${category}-${id}`).
   * - Updates the {@link currentDetail} signal.
   *
   * @returns The normalized {@link MediaItem}, or `null` if the request fails.
   */
  async loadDetails(category: MediaCategory, id: number): Promise<MediaItem | null> {
    const cacheKey: DetailsCacheKey = `${category}-${id}`;

    if (this.detailsCache.has(cacheKey)) {
      const cached = this.detailsCache.get(cacheKey)!;
      this._currentDetail.set(cached);
      return cached;
    }

    let result: MediaItem | null = null;

    await this.run(async () => {
      const tmdbCategory =
        category === MediaCategory.Anime ? MediaCategory.TvSeries : category;

      const raw = await firstValueFrom(
        tmdbCategory === MediaCategory.Movie
          ? this.tmdb.getMovieDetails(id)
          : this.tmdb.getTvDetails(id),
      );

      const item = this.normalizeDetails(raw, category);
      this.detailsCache.set(cacheKey, item);
      this._currentDetail.set(item);
      result = item;
    });

    return result;
  }

  /**
   * Lazily fetches episode data for a specific TV/Anime season.
   *
   * Episodes are intentionally NOT loaded with {@link loadDetails} because
   * TMDB's /tv/{id} response does not include full episode lists.
   *
   * @param tvId         - TMDB show id.
   * @param seasonNumber - Season number (1-indexed).
   * @returns Normalized {@link Episode} array, or empty array on error.
   */
  async loadSeasonEpisodes(tvId: number, seasonNumber: number): Promise<Episode[]> {
    let episodes: Episode[] = [];

    await this.run(async () => {
      const raw = await firstValueFrom(this.tmdb.getSeasonEpisodes(tvId, seasonNumber));
      episodes = this.normalizeEpisodes(raw);
    });

    return episodes;
  }

  // ── Normalization helpers ──────────────────────────────────────────────────

  /**
   * Normalizes a raw TMDB list-item into a {@link MediaItem}.
   * Genre list items only carry `genre_ids`, so genres array is populated
   * with id-only Genre objects (no name resolution at list level).
   *
   * @internal
   */
  private normalizeListItem(raw: TmdbMediaRaw, category: MediaCategory): MediaItem {
    return {
      id: raw.id,
      category,
      title: raw.title ?? raw.name ?? '',
      releaseDate: raw.release_date ?? raw.first_air_date ?? '',
      overview: raw.overview,
      posterUrl: buildImageUrl(this.config.imageBaseUrl, raw.poster_path, 'poster', 'large'),
      backdropUrl: buildImageUrl(this.config.imageBaseUrl, raw.backdrop_path, 'backdrop', 'large'),
      voteAverage: raw.vote_average,
      voteCount: raw.vote_count,
      popularity: raw.popularity,
      genres: raw.genre_ids.map(gid => ({ id: gid, name: '' })),
      originalLanguage: raw.original_language,
      adult: raw.adult,
    };
  }

  /**
   * Normalizes a fully-detailed TMDB response into a {@link MediaItem}.
   * Details responses include the full genre objects with names.
   *
   * @internal
   */
  private normalizeDetails(raw: TmdbDetailsRaw, category: MediaCategory): MediaItem {
    const genres: Genre[] = (raw.genres ?? []).map((g: TmdbGenreRaw) => ({
      id: g.id,
      name: g.name,
    }));

    return {
      id: raw.id,
      category,
      title: raw.title ?? raw.name ?? '',
      releaseDate: raw.release_date ?? raw.first_air_date ?? '',
      overview: raw.overview,
      posterUrl: buildImageUrl(this.config.imageBaseUrl, raw.poster_path, 'poster', 'large'),
      backdropUrl: buildImageUrl(
        this.config.imageBaseUrl,
        raw.backdrop_path,
        'backdrop',
        'original',
      ),
      voteAverage: raw.vote_average,
      voteCount: raw.vote_count,
      popularity: raw.popularity,
      genres,
      originalLanguage: raw.original_language,
      adult: raw.adult,
      // Detail-only fields
      tagline: raw.tagline,
      homepage: raw.homepage,
      status: raw.status,
      runtime: raw.runtime,
      budget: raw.budget,
      revenue: raw.revenue,
      imdbId: raw.imdb_id,
      numberOfSeasons: raw.number_of_seasons,
      numberOfEpisodes: raw.number_of_episodes,
      episodeRunTime: raw.episode_run_time,
      inProduction: raw.in_production,
      lastAirDate: raw.last_air_date,
    };
  }

  /**
   * Normalizes a raw paged TMDB response into {@link PagedResult}.
   * When `category` is omitted, per-item category is inferred from the
   * `media_type` field (used for multi-search results).
   *
   * @internal
   */
  private normalizePagedResult(
    raw: TmdbPagedResponseRaw<TmdbMediaRaw>,
    category?: MediaCategory,
  ): PagedResult<MediaItem> {
    return {
      page: raw.page,
      totalPages: raw.total_pages,
      totalResults: raw.total_results,
      results: raw.results.map(r =>
        this.normalizeListItem(r, category ?? inferCategoryFromRaw(r)),
      ),
    };
  }

  /**
   * Normalizes a TMDB season detail response into a {@link Episode} array.
   *
   * @internal
   */
  private normalizeEpisodes(raw: TmdbSeasonDetailRaw): Episode[] {
    return raw.episodes.map((ep: TmdbEpisodeRaw) => ({
      id: ep.id,
      title: ep.name,
      overview: ep.overview,
      episodeNumber: ep.episode_number,
      seasonNumber: ep.season_number,
      airDate: ep.air_date,
      runtime: ep.runtime,
      stillUrl: buildImageUrl(this.config.imageBaseUrl, ep.still_path, 'backdrop', 'medium'),
      voteAverage: ep.vote_average,
      voteCount: ep.vote_count,
    }));
  }

  /**
   * Normalizes a raw TMDB season object (from a show's season list) into
   * a {@link Season}.  Used when the caller needs season meta-data only.
   *
   * @internal
   */
  normalizeSeason(raw: TmdbSeasonRaw): Season {
    return {
      id: raw.id,
      title: raw.name,
      overview: raw.overview,
      seasonNumber: raw.season_number,
      episodeCount: raw.episode_count,
      airDate: raw.air_date,
      posterUrl: buildImageUrl(this.config.imageBaseUrl, raw.poster_path, 'poster', 'medium'),
    };
  }

  // ── Error / loading wrapper ────────────────────────────────────────────────

  /**
   * Wraps an async operation with loading-state management and error capture.
   * Components never need try/catch — errors surface via the {@link error} signal.
   *
   * @internal
   */
  private async run(operation: () => Promise<void>): Promise<void> {
    this.isLoading.set(true);
    this.error.set(null);
    try {
      await operation();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred.';
      this.error.set(message);
    } finally {
      this.isLoading.set(false);
    }
  }
}
