import { InjectionToken } from '@angular/core';

/**
 * Strongly-typed configuration shape for the TMDB API.
 * Provided once at the root level (e.g., in app.config.ts) so every
 * dependent—service, interceptor, utility—receives the same sealed object.
 */
export interface TmdbConfig {
  /** Base URL for all TMDB API v3 REST endpoints (no trailing slash). */
  readonly apiBaseUrl: string;
  /** Base URL for TMDB image CDN (no trailing slash). */
  readonly imageBaseUrl: string;
  /**
   * OAuth 2.0 Bearer read-access token (recommended over v3 API key).
   * If you prefer the older `api_key` query-param approach, replace
   * usages in the interceptor accordingly.
   */
  readonly bearerToken: string;
}

/**
 * InjectionToken used to provide {@link TmdbConfig} through Angular's DI.
 *
 * @example
 * // app.config.ts
 * export const appConfig: ApplicationConfig = {
 *   providers: [
 *     { provide: TMDB_CONFIG, useValue: environment.tmdb },
 *   ],
 * };
 */
export const TMDB_CONFIG = new InjectionToken<TmdbConfig>('TMDB_CONFIG');
