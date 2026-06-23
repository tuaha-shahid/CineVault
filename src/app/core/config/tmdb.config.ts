import { InjectionToken } from '@angular/core';

/**
 * Strongly-typed configuration shape for the TMDB API.
 * Provided once at the root level (in app.config.ts) so every
 * dependent—service, interceptor, utility—receives the same sealed object.
 */
export interface TmdbConfig {
  /** Base URL for all TMDB API v3 REST endpoints (no trailing slash). */
  readonly apiBaseUrl: string;
  /** Base URL for TMDB image CDN (no trailing slash). */
  readonly imageBaseUrl: string;
  /**
   * TMDB v3 API Key (32-character hex string).
   */
  readonly apiKey: string;
  /**
   * Default language for all API requests in ISO 639-1 + ISO 3166-1 format.
   * Example: 'en-US'. Changing this single value re-languages the entire app.
   */
  readonly defaultLanguage: string;
  /** Base URL for the streaming backend (local or production). */
  readonly streamBaseUrl: string;
}

/**
 * InjectionToken used to provide {@link TmdbConfig} through Angular's DI.
 */
export const TMDB_CONFIG = new InjectionToken<TmdbConfig>('TMDB_CONFIG');
