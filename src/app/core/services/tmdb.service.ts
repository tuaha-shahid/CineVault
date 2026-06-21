import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { TMDB_CONFIG } from '../config/tmdb.config';
import { TmdbMediaRaw, TmdbDetailsRaw } from '../models/media.model';
import { TmdbPagedResponseRaw } from '../models/api-response.model';
import { TmdbSeasonDetailRaw } from '../models/season-episode.model';
import { ANIMATION_GENRE_ID, JAPAN_ORIGIN_COUNTRY } from '../models/genre.model';

/**
 * Pure HTTP layer for the TMDB REST API.
 *
 * Design constraints (enforced):
 * - Zero state, zero caching, zero normalization.
 * - Returns raw TMDB snake_case shapes exactly as received.
 * - Accepts and returns Observables at the HTTP boundary — callers convert to
 *   Promises where appropriate (MediaStoreService uses `firstValueFrom`).
 * - All snake_case types used here are kept private to the service layer and
 *   must never be imported by components.
 *
 * Unit testing: inject a mock `HttpClient` via `TestBed.configureTestingModule`
 * — no other dependencies required.
 */
@Injectable({ providedIn: 'root' })
export class TmdbService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(TMDB_CONFIG);

  // ── Helpers ────────────────────────────────────────────────────────────────

  private url(path: string): string {
    const base = this.config.apiBaseUrl.replace(/\/+$/, '');
    return `${base}${path}`;
  }

  private pageParam(page?: number): HttpParams {
    return page !== undefined
      ? new HttpParams().set('page', String(page))
      : new HttpParams();
  }

  // ── Trending ───────────────────────────────────────────────────────────────

  /**
   * Fetches trending content for all media types.
   * @param window - `'day'` or `'week'` trending window.
   */
  getTrending(
    window: 'day' | 'week',
  ): Observable<TmdbPagedResponseRaw<TmdbMediaRaw>> {
    return this.http.get<TmdbPagedResponseRaw<TmdbMediaRaw>>(
      this.url(`/trending/all/${window}`),
    );
  }

  // ── Movies ─────────────────────────────────────────────────────────────────

  /** Fetches popular movies. */
  getPopularMovies(page?: number): Observable<TmdbPagedResponseRaw<TmdbMediaRaw>> {
    return this.http.get<TmdbPagedResponseRaw<TmdbMediaRaw>>(
      this.url('/movie/popular'),
      { params: this.pageParam(page) },
    );
  }

  /** Fetches movie details by TMDB id. */
  getMovieDetails(id: number): Observable<TmdbDetailsRaw> {
    return this.http.get<TmdbDetailsRaw>(this.url(`/movie/${id}`));
  }

  // ── TV Series ──────────────────────────────────────────────────────────────

  /** Fetches popular TV series (excludes anime — use {@link getAnime} for that). */
  getPopularTvSeries(page?: number): Observable<TmdbPagedResponseRaw<TmdbMediaRaw>> {
    return this.http.get<TmdbPagedResponseRaw<TmdbMediaRaw>>(
      this.url('/tv/popular'),
      { params: this.pageParam(page) },
    );
  }

  /** Fetches TV series details by TMDB id. */
  getTvDetails(id: number): Observable<TmdbDetailsRaw> {
    return this.http.get<TmdbDetailsRaw>(this.url(`/tv/${id}`));
  }

  // ── Anime ──────────────────────────────────────────────────────────────────

  /**
   * Fetches anime via TMDB's /discover/tv endpoint filtered by:
   * - Animation genre (id {@link ANIMATION_GENRE_ID})
   * - Japanese origin country ({@link JAPAN_ORIGIN_COUNTRY})
   *
   * Anime is NOT a separate TMDB API — this is the canonical way to retrieve it.
   */
  getAnime(page?: number): Observable<TmdbPagedResponseRaw<TmdbMediaRaw>> {
    const params = new HttpParams()
      .set('with_genres', String(ANIMATION_GENRE_ID))
      .set('with_origin_country', JAPAN_ORIGIN_COUNTRY)
      .set('sort_by', 'popularity.desc')
      .set('page', String(page ?? 1));

    return this.http.get<TmdbPagedResponseRaw<TmdbMediaRaw>>(
      this.url('/discover/tv'),
      { params },
    );
  }

  // ── Search ─────────────────────────────────────────────────────────────────

  /**
   * Searches all media types via TMDB multi-search.
   * Results include both movies and TV shows (and persons — filter at the
   * call site in MediaStoreService).
   */
  searchMulti(query: string, page?: number): Observable<TmdbPagedResponseRaw<TmdbMediaRaw>> {
    const params = new HttpParams()
      .set('query', query)
      .set('page', String(page ?? 1));

    return this.http.get<TmdbPagedResponseRaw<TmdbMediaRaw>>(
      this.url('/search/multi'),
      { params },
    );
  }

  // ── Season episodes ────────────────────────────────────────────────────────

  /**
   * Lazily fetches a single season's episode list.
   * This is intentionally a separate call from {@link getTvDetails} because
   * TMDB's /tv/{id} response does NOT include full episode data.
   *
   * @param tvId         - TMDB show id.
   * @param seasonNumber - Season number (1-indexed as TMDB expects).
   */
  getSeasonEpisodes(
    tvId: number,
    seasonNumber: number,
  ): Observable<TmdbSeasonDetailRaw> {
    return this.http.get<TmdbSeasonDetailRaw>(
      this.url(`/tv/${tvId}/season/${seasonNumber}`),
    );
  }
}
