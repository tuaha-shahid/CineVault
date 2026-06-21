import { MediaCategory, MediaItem } from '../models/media.model';

// ─────────────────────────────────────────────────────────────────────────────
// MediaItem type guards
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Narrows a {@link MediaItem} to one whose category is {@link MediaCategory.Movie}.
 *
 * @example
 * if (isMovie(item)) {
 *   console.log(item.runtime); // safely accessible
 * }
 */
export function isMovie(item: MediaItem): item is MediaItem & { category: MediaCategory.Movie } {
  return item.category === MediaCategory.Movie;
}

/**
 * Narrows a {@link MediaItem} to one whose category is {@link MediaCategory.TvSeries}.
 */
export function isTvSeries(
  item: MediaItem,
): item is MediaItem & { category: MediaCategory.TvSeries } {
  return item.category === MediaCategory.TvSeries;
}

/**
 * Narrows a {@link MediaItem} to one whose category is {@link MediaCategory.Anime}.
 */
export function isAnime(item: MediaItem): item is MediaItem & { category: MediaCategory.Anime } {
  return item.category === MediaCategory.Anime;
}

/**
 * Narrows a {@link MediaItem} to one that is either TV or Anime (i.e., has
 * season / episode data available).
 */
export function isTvOrAnime(
  item: MediaItem,
): item is MediaItem & { category: MediaCategory.TvSeries | MediaCategory.Anime } {
  return item.category === MediaCategory.TvSeries || item.category === MediaCategory.Anime;
}

// ─────────────────────────────────────────────────────────────────────────────
// MediaCategory type guard (raw value → enum)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns `true` when `value` is a valid {@link MediaCategory} enum member.
 * Useful for route param validation before calling service methods.
 */
export function isMediaCategory(value: unknown): value is MediaCategory {
  return (
    value === MediaCategory.Movie ||
    value === MediaCategory.TvSeries ||
    value === MediaCategory.Anime
  );
}
