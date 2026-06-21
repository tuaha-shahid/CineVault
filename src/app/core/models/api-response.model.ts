// ─────────────────────────────────────────────────────────────────────────────
// Generic API response wrappers — kept deliberately minimal so they model only
// what the app actually consumes. Extend as TMDB endpoints require.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Raw TMDB paginated list response.
 * The generic parameter `T` is the per-item raw shape (e.g. TmdbMediaRaw).
 *
 * @internal — only TmdbService should reference this type.
 */
export interface TmdbPagedResponseRaw<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

/**
 * Normalized, app-facing paginated result returned after MediaStoreService
 * processes a paged TMDB response.
 */
export interface PagedResult<T> {
  page: number;
  results: T[];
  totalPages: number;
  totalResults: number;
}
