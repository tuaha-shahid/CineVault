import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { Observable, retry, timer, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { TMDB_CONFIG } from '../config/tmdb.config';
import { TmdbMediaRaw, TmdbDetailsRaw } from '../models/media.model';
import { TmdbPagedResponseRaw } from '../models/api-response.model';
import { TmdbSeasonDetailRaw } from '../models/season-episode.model';
import { TmdbErrorResponse } from '../models/tmdb-error.model';
import { ANIMATION_GENRE_ID, JAPAN_ORIGIN_COUNTRY } from '../models/genre.model';
import { resolveTmdbError } from '../utils/tmdb-error-messages.util';

// ─────────────────────────────────────────────────────────────────────────────
// Find-by-external-ID response shape
// ─────────────────────────────────────────────────────────────────────────────

export interface TmdbFindResult {
  movie_results: TmdbMediaRaw[];
  tv_results: TmdbMediaRaw[];
  person_results: unknown[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Details with appended sub-resources (videos, images, credits)
// ─────────────────────────────────────────────────────────────────────────────

export interface TmdbVideoRaw {
  id: string;
  iso_639_1: string;
  iso_3166_1: string;
  key: string;
  name: string;
  site: string;
  size: number;
  type: string;
  official: boolean;
  published_at: string;
}

export interface TmdbCastMemberRaw {
  id: number;
  name: string;
  original_name: string;
  character: string;
  profile_path: string | null;
  order: number;
  known_for_department: string;
}

export interface TmdbCrewMemberRaw {
  id: number;
  name: string;
  original_name: string;
  job: string;
  department: string;
  profile_path: string | null;
}

export interface TmdbImageRaw {
  aspect_ratio: number;
  file_path: string;
  height: number;
  width: number;
  vote_average: number;
  vote_count: number;
}

export interface TmdbDetailsWithExtrasRaw extends TmdbDetailsRaw {
  videos?: { results: TmdbVideoRaw[] };
  images?: { backdrops: TmdbImageRaw[]; posters: TmdbImageRaw[]; logos: TmdbImageRaw[] };
  credits?: { cast: TmdbCastMemberRaw[]; crew: TmdbCrewMemberRaw[] };
}

// ─────────────────────────────────────────────────────────────────────────────
// Custom error class for TMDB-specific failures
// ─────────────────────────────────────────────────────────────────────────────

export class TmdbApiError extends Error {
  constructor(
    public readonly httpStatus: number,
    public readonly tmdbStatusCode: number | undefined,
    public readonly friendlyMessage: string,
  ) {
    super(friendlyMessage);
    this.name = 'TmdbApiError';
  }
}

/**
 * Pure HTTP layer for the TMDB REST API.
 *
 * Design constraints (enforced):
 * - Zero state, zero caching, zero normalization.
 * - Returns raw TMDB snake_case shapes exactly as received.
 * - Every method includes the configured `language` param.
 * - HTTP 429 (rate limit) triggers a single 1s-delayed retry before surfacing.
 * - All errors are mapped through the friendly TMDB error message utility.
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

  /** Builds base params with language always included. */
  private baseParams(extras?: Record<string, string>): HttpParams {
    let params = new HttpParams().set('language', this.config.defaultLanguage);
    if (extras) {
      Object.entries(extras).forEach(([k, v]) => {
        params = params.set(k, v);
      });
    }
    return params;
  }

  /**
   * Wraps every outgoing Observable with:
   * 1. A single retry on HTTP 429 (rate limit) with 1s backoff.
   * 2. Error mapping to TmdbApiError with a user-friendly message.
   */
  private withErrorHandling<T>(source: Observable<T>): Observable<T> {
    return source.pipe(
      retry({
        count: 1,
        delay: (error: HttpErrorResponse) => {
          if (error.status === 429) {
            return timer(1000);
          }
          return throwError(() => error);
        },
      }),
      catchError((error: HttpErrorResponse) => {
        const body = error.error as TmdbErrorResponse | undefined;
        const friendly = resolveTmdbError(body?.status_code, body?.status_message);
        return throwError(() => new TmdbApiError(error.status, body?.status_code, friendly));
      }),
    );
  }

  // ── Trending ───────────────────────────────────────────────────────────────

  getTrending(window: 'day' | 'week'): Observable<TmdbPagedResponseRaw<TmdbMediaRaw>> {
    return this.withErrorHandling(
      this.http.get<TmdbPagedResponseRaw<TmdbMediaRaw>>(
        this.url(`/trending/all/${window}`),
        { params: this.baseParams() },
      ),
    );
  }

  // ── Movies ─────────────────────────────────────────────────────────────────

  getPopularMovies(page?: number, region?: string): Observable<TmdbPagedResponseRaw<TmdbMediaRaw>> {
    const extras: Record<string, string> = { page: String(page ?? 1) };
    if (region) extras['region'] = region;
    return this.withErrorHandling(
      this.http.get<TmdbPagedResponseRaw<TmdbMediaRaw>>(
        this.url('/movie/popular'),
        { params: this.baseParams(extras) },
      ),
    );
  }

  getMovieDetails(id: number, appendToResponse?: string[]): Observable<TmdbDetailsWithExtrasRaw> {
    const extras: Record<string, string> = {};
    if (appendToResponse?.length) {
      extras['append_to_response'] = appendToResponse.join(',');
    }
    return this.withErrorHandling(
      this.http.get<TmdbDetailsWithExtrasRaw>(
        this.url(`/movie/${id}`),
        { params: this.baseParams(extras) },
      ),
    );
  }

  // ── TV Series ──────────────────────────────────────────────────────────────

  getPopularTvSeries(page?: number): Observable<TmdbPagedResponseRaw<TmdbMediaRaw>> {
    return this.withErrorHandling(
      this.http.get<TmdbPagedResponseRaw<TmdbMediaRaw>>(
        this.url('/tv/popular'),
        { params: this.baseParams({ page: String(page ?? 1) }) },
      ),
    );
  }

  getTvDetails(id: number, appendToResponse?: string[]): Observable<TmdbDetailsWithExtrasRaw> {
    const extras: Record<string, string> = {};
    if (appendToResponse?.length) {
      extras['append_to_response'] = appendToResponse.join(',');
    }
    return this.withErrorHandling(
      this.http.get<TmdbDetailsWithExtrasRaw>(
        this.url(`/tv/${id}`),
        { params: this.baseParams(extras) },
      ),
    );
  }

  // ── Anime ──────────────────────────────────────────────────────────────────

  getAnime(page?: number): Observable<TmdbPagedResponseRaw<TmdbMediaRaw>> {
    return this.withErrorHandling(
      this.http.get<TmdbPagedResponseRaw<TmdbMediaRaw>>(
        this.url('/discover/tv'),
        {
          params: this.baseParams({
            with_genres: String(ANIMATION_GENRE_ID),
            with_origin_country: JAPAN_ORIGIN_COUNTRY,
            sort_by: 'popularity.desc',
            page: String(page ?? 1),
          }),
        },
      ),
    );
  }

  // ── Search ─────────────────────────────────────────────────────────────────

  searchMulti(query: string, page?: number): Observable<TmdbPagedResponseRaw<TmdbMediaRaw>> {
    return this.withErrorHandling(
      this.http.get<TmdbPagedResponseRaw<TmdbMediaRaw>>(
        this.url('/search/multi'),
        { params: this.baseParams({ query, page: String(page ?? 1) }) },
      ),
    );
  }

  // ── Season episodes ────────────────────────────────────────────────────────

  getSeasonEpisodes(tvId: number, seasonNumber: number): Observable<TmdbSeasonDetailRaw> {
    return this.withErrorHandling(
      this.http.get<TmdbSeasonDetailRaw>(
        this.url(`/tv/${tvId}/season/${seasonNumber}`),
        { params: this.baseParams() },
      ),
    );
  }

  // ── Find by External ID ────────────────────────────────────────────────────

  /**
   * Resolves an external ID (IMDB, TVDB) to TMDB results.
   * See: https://developer.themoviedb.org/docs/finding-data
   */
  findByExternalId(
    externalId: string,
    source: 'imdb_id' | 'tvdb_id',
  ): Observable<TmdbFindResult> {
    return this.withErrorHandling(
      this.http.get<TmdbFindResult>(
        this.url(`/find/${externalId}`),
        { params: this.baseParams({ external_source: source }) },
      ),
    );
  }

  getStreamData(
    category: 'movie' | 'tv',
    id: number,
    season?: number,
    episode?: number
  ): Observable<any> {
    const baseUrl = this.config.streamBaseUrl.replace(/\/+$/, '');
    const path = category === 'movie' 
      ? `/${id}` 
      : `/${id}/${season}/${episode}`;
    
    return this.withErrorHandling(
      this.http.get<any>(`${baseUrl}/${category}${path}`)
    );
  }
}
