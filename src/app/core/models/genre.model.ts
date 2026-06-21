// ─────────────────────────────────────────────────────────────────────────────
// RAW TMDB shapes — private to the service layer; never exported to components.
// ─────────────────────────────────────────────────────────────────────────────

/** @internal Raw genre object exactly as TMDB returns it. */
export interface TmdbGenreRaw {
  id: number;
  name: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// App-facing, normalized interfaces
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Normalized genre used throughout the application.
 * Maps 1-to-1 to {@link TmdbGenreRaw} but exists as a stable public contract
 * decoupled from the TMDB wire format.
 */
export interface Genre {
  id: number;
  name: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

/** TMDB genre id for Animation — used to filter Anime from /discover/tv. */
export const ANIMATION_GENRE_ID = 16;

/** ISO 3166-1 alpha-2 country code for Japan — used as the Anime origin filter. */
export const JAPAN_ORIGIN_COUNTRY = 'JP';
