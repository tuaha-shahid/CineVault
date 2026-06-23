import { Genre, TmdbGenreRaw } from './genre.model';
import { TmdbSeasonRaw, Season } from './season-episode.model';

// ─────────────────────────────────────────────────────────────────────────────
// Canonical category enum
// ─────────────────────────────────────────────────────────────────────────────

/**
 * The single source of truth for media categories across the entire app.
 * Component code must always use this enum; never use raw string literals
 * such as `'movie'` or `'tv'` at call sites.
 */
export enum MediaCategory {
  Movie = 'movie',
  TvSeries = 'tv',
  Anime = 'anime',
}

// ─────────────────────────────────────────────────────────────────────────────
// RAW TMDB shapes — @internal; never referenced outside the service layer.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Raw list-item shape returned by TMDB's /trending, /discover, and /search
 * endpoints for both movies and TV shows.
 *
 * @internal
 */
export interface TmdbMediaRaw {
  id: number;
  media_type?: string;           // present in /trending/all
  title?: string;                // movies
  name?: string;                 // tv / anime
  original_title?: string;       // movies
  original_name?: string;        // tv / anime
  release_date?: string;         // movies  (YYYY-MM-DD)
  first_air_date?: string;       // tv / anime
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  vote_count: number;
  popularity: number;
  genre_ids: number[];
  origin_country?: string[];
  original_language: string;
  adult: boolean;
}

/**
 * Raw detail shape returned by TMDB's /movie/{id} and /tv/{id} endpoints.
 * Extends the list-item shape with extra fields present only on detail calls.
 *
 * @internal
 */
export interface TmdbDetailsRaw extends Omit<TmdbMediaRaw, 'genre_ids'> {
  genres: TmdbGenreRaw[];
  tagline?: string;
  homepage?: string;
  status?: string;
  // Movie-only
  runtime?: number;
  budget?: number;
  revenue?: number;
  imdb_id?: string;
  // TV-only
  number_of_seasons?: number;
  number_of_episodes?: number;
  episode_run_time?: number[];
  in_production?: boolean;
  networks?: Array<{ id: number; name: string; logo_path: string | null }>;
  last_air_date?: string;
  seasons?: TmdbSeasonRaw[];
}

// ─────────────────────────────────────────────────────────────────────────────
// App-facing, normalized interfaces — the only types components ever see.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Trailer/Video info normalized from TMDB.
 */
export interface MediaVideo {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string; // 'Trailer', 'Teaser', etc.
  isOfficial: boolean;
}

/**
 * Cast member normalized from TMDB.
 */
export interface CastMember {
  id: number;
  name: string;
  character: string;
  profileUrl: string | null;
}

/**
 * Crew member normalized from TMDB.
 */
export interface CrewMember {
  id: number;
  name: string;
  job: string;
  profileUrl: string | null;
}

/**
 * Bundled extra data returned by details calls with append_to_response.
 */
export interface DetailsExtras {
  videos: MediaVideo[];
  cast: CastMember[];
  crew: CrewMember[];
}

/**
 * Unified media item interface.  Both movies and TV shows (including anime)
 * normalize into this shape.  Components must never see a raw TMDB shape.
 */
export interface MediaItem {
  /** TMDB numeric id. */
  id: number;
  /** The category this item was fetched under. */
  category: MediaCategory;
  /** Unified title — normalized from `title` (movie) or `name` (tv/anime). */
  title: string;
  /** Unified release date — from `release_date` or `first_air_date`. */
  releaseDate: string;
  overview: string;
  /** Resolved full CDN poster URL via {@link buildImageUrl}; `null` when absent. */
  posterUrl: string | null;
  /** Resolved full CDN backdrop URL; `null` when absent. */
  backdropUrl: string | null;
  voteAverage: number;
  voteCount: number;
  popularity: number;
  genres: Genre[];
  originalLanguage: string;
  adult: boolean;

  // ── Detail-only fields (undefined until loadDetails is called) ──────────
  tagline?: string;
  homepage?: string;
  status?: string;
  // Movie
  runtime?: number;
  budget?: number;
  revenue?: number;
  imdbId?: string;
  // TV / Anime
  numberOfSeasons?: number;
  numberOfEpisodes?: number;
  episodeRunTime?: number[];
  inProduction?: boolean;
  lastAirDate?: string;
  seasons?: Season[];

  // ── Appended extras (via append_to_response) ─────────────────────────────
  extras?: DetailsExtras;
}

// ─────────────────────────────────────────────────────────────────────────────
// Type guard helper (delegates to media-type.guard.ts for the full guard set)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns the {@link MediaCategory} inferred from a raw TMDB list item.
 * Used exclusively inside the service layer during normalization.
 *
 * @internal
 */
export function inferCategoryFromRaw(
  raw: TmdbMediaRaw,
  explicitCategory?: MediaCategory,
): MediaCategory {
  if (explicitCategory !== undefined) return explicitCategory;
  if (raw.media_type === 'movie' || raw.release_date !== undefined) {
    return MediaCategory.Movie;
  }
  return MediaCategory.TvSeries;
}
