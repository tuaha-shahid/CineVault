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
import { TmdbApiError, TmdbDetailsWithExtrasRaw, TmdbCastMemberRaw, TmdbCrewMemberRaw, TmdbVideoRaw } from './tmdb.service';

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
  private readonly _currentSearchQuery = signal<string>('');
  private readonly _currentDetail = signal<MediaItem | null>(null);
  private readonly _currentStream = signal<any | null>(null);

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
  readonly currentSearchQuery: Signal<string> = this._currentSearchQuery.asReadonly();

  /** Details for the currently viewed media item. */
  readonly currentDetail: Signal<MediaItem | null> = this._currentDetail.asReadonly();
  readonly currentStream: Signal<any | null> = this._currentStream.asReadonly();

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
   * @param page   - 1-indexed page number (defaults to 1).
   * @param region - Optional ISO 3166-1 country code.
   */
  async loadMovies(page?: number, region?: string): Promise<void> {
    await this.run(async () => {
      const raw = await firstValueFrom(this.tmdb.getPopularMovies(page, region));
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
  async search(query: string, page: number = 1): Promise<void> {
    this._currentSearchQuery.set(query);
    await this.run(async () => {
      const raw = await firstValueFrom(this.tmdb.searchMulti(query, page));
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
   * Loads full details for a media item, including trailers, cast, and crew.
   *
   * - Returns the cached {@link MediaItem} immediately on subsequent calls.
   *   (CACHE NOTE: Append-to-response data is cached alongside base details).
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

      // Bundle extra info (trailers, credits) into the same single HTTP request
      const extras = ['videos', 'credits', 'images'];

      const raw = await firstValueFrom(
        tmdbCategory === MediaCategory.Movie
          ? this.tmdb.getMovieDetails(id, extras)
          : this.tmdb.getTvDetails(id, extras),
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
  /**
   * Resolves an IMDB or TVDB external ID to a normalized MediaItem.
   *
   * @returns The normalized {@link MediaItem}, or `null` if no match is found.
   */
  async findByExternalId(
    externalId: string,
    source: 'imdb_id' | 'tvdb_id' = 'imdb_id',
  ): Promise<MediaItem | null> {
    let result: MediaItem | null = null;

    await this.run(async () => {
      const raw = await firstValueFrom(this.tmdb.findByExternalId(externalId, source));

      // TMDB returns arrays per type for /find. We take the first match.
      const match = raw.movie_results[0] ?? raw.tv_results[0];
      if (match) {
        result = this.normalizeListItem(match, inferCategoryFromRaw(match));
      }
    });

    return result;
  }

  /**
   * Lazily fetches episode data for a specific TV/Anime season.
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

  /**
   * Loads stream data from the backend.
   */
  async loadStream(
    category: 'movie' | 'tv',
    id: number,
    season?: number,
    episode?: number
  ): Promise<void> {
    this._currentStream.set(null); // Force reset to clear previous state
    await this.run(async () => {
      const data = await firstValueFrom(this.tmdb.getStreamData(category, id, season, episode));
      this._currentStream.set(data);
    });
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
  private normalizeDetails(raw: TmdbDetailsWithExtrasRaw, category: MediaCategory): MediaItem {
    const genres: Genre[] = (raw.genres ?? []).map((g: any) => ({
      id: g.id,
      name: g.name,
    }));

    const item: MediaItem = {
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
      seasons: (raw.seasons || []).map(s => this.normalizeSeason(s)),
    };

    // Normalize appended extras if they exist
    if (raw.videos || raw.credits) {
      item.extras = {
        videos: (raw.videos?.results ?? [])
          .filter(v => v.site === 'YouTube') // App mostly cares about YouTube trailers
          .map((v: TmdbVideoRaw) => ({
            id: v.id,
            key: v.key,
            name: v.name,
            site: v.site,
            type: v.type,
            isOfficial: v.official,
          })),
        cast: (raw.credits?.cast ?? [])
          .slice(0, 10) // Limit to top 10 billed
          .map((c: TmdbCastMemberRaw) => ({
            id: c.id,
            name: c.name,
            character: c.character,
            profileUrl: buildImageUrl(this.config.imageBaseUrl, c.profile_path, 'poster', 'small'),
          })),
        crew: (raw.credits?.crew ?? [])
          .filter(c => ['Director', 'Producer', 'Executive Producer', 'Writer'].includes(c.job))
          .map((c: TmdbCrewMemberRaw) => ({
            id: c.id,
            name: c.name,
            job: c.job,
            profileUrl: buildImageUrl(this.config.imageBaseUrl, c.profile_path, 'poster', 'small'),
          })),
      };
    }

    return item;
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
      if (err instanceof TmdbApiError) {
        this.error.set(err.friendlyMessage);
      } else {
        this.error.set(err instanceof Error ? err.message : 'An unexpected error occurred.');
      }
    } finally {
      this.isLoading.set(false);
    }
  }
}
