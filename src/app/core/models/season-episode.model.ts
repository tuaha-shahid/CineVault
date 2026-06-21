// ─────────────────────────────────────────────────────────────────────────────
// RAW TMDB shapes — @internal; never exported to / imported by components.
// ─────────────────────────────────────────────────────────────────────────────

/** @internal Raw episode as returned by TMDB's /tv/{id}/season/{n} endpoint. */
export interface TmdbEpisodeRaw {
  id: number;
  name: string;
  overview: string;
  episode_number: number;
  season_number: number;
  air_date: string | null;
  runtime: number | null;
  still_path: string | null;
  vote_average: number;
  vote_count: number;
}

/** @internal Raw season list-item as returned by TMDB's /tv/{id} endpoint. */
export interface TmdbSeasonRaw {
  id: number;
  name: string;
  overview: string;
  season_number: number;
  episode_count: number;
  air_date: string | null;
  poster_path: string | null;
}

/** @internal Full season detail response from TMDB's /tv/{id}/season/{n}. */
export interface TmdbSeasonDetailRaw {
  id: number;
  name: string;
  overview: string;
  season_number: number;
  air_date: string | null;
  poster_path: string | null;
  episodes: TmdbEpisodeRaw[];
}

// ─────────────────────────────────────────────────────────────────────────────
// App-facing normalized interfaces — what components consume.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Normalized episode.  Components should never reference {@link TmdbEpisodeRaw}.
 *
 * Note: Episodes are NOT eagerly loaded with the main detail call.
 * Use `MediaStoreService.loadSeasonEpisodes(tvId, seasonNumber)` to fetch them.
 */
export interface Episode {
  id: number;
  title: string;
  overview: string;
  episodeNumber: number;
  seasonNumber: number;
  airDate: string | null;
  /** Runtime in minutes; `null` when TMDB doesn't provide it. */
  runtime: number | null;
  /** Full CDN still URL resolved via {@link buildImageUrl}; `null` when absent. */
  stillUrl: string | null;
  voteAverage: number;
  voteCount: number;
}

/**
 * Normalized season meta-data (no episodes array — see note on {@link Episode}).
 */
export interface Season {
  id: number;
  title: string;
  overview: string;
  seasonNumber: number;
  episodeCount: number;
  airDate: string | null;
  /** Full CDN poster URL; `null` when absent. */
  posterUrl: string | null;
}
