/**
 * Canonical size keys used by the application.
 * The backing TMDB size string is resolved through {@link IMAGE_SIZES}.
 * Call sites must NEVER hardcode strings like 'w500' or 'original'.
 */
export type ImageKind = 'poster' | 'backdrop';

/**
 * Typed size descriptors per image kind.
 * Add entries here as design requirements evolve.
 */
export interface ImageSizeMap {
  poster: 'small' | 'medium' | 'large' | 'original';
  backdrop: 'small' | 'medium' | 'large' | 'original';
}

/**
 * Mapping from semantic size keys → actual TMDB size path segments.
 * Centralised here so a single change propagates everywhere.
 */
export const IMAGE_SIZES: {
  poster: Record<ImageSizeMap['poster'], string>;
  backdrop: Record<ImageSizeMap['backdrop'], string>;
} = {
  poster: {
    small: 'w185',
    medium: 'w342',
    large: 'w500',
    original: 'original',
  },
  backdrop: {
    small: 'w300',
    medium: 'w780',
    large: 'w1280',
    original: 'original',
  },
} as const;

/**
 * Builds a fully-qualified TMDB image URL.
 *
 * @param imageBaseUrl - The CDN base URL from {@link TmdbConfig} (no trailing slash).
 * @param rawPath      - The raw path string returned by TMDB (e.g. '/abc123.jpg').
 *                       If falsy, returns `null` so callers can show a placeholder.
 * @param kind         - Whether this is a 'poster' or 'backdrop' image.
 * @param size         - Semantic size key (resolved to a TMDB size segment internally).
 *
 * @returns The full CDN URL, or `null` when `rawPath` is absent.
 *
 * @example
 * buildImageUrl(config.imageBaseUrl, item.poster_path, 'poster', 'medium');
 * // → 'https://image.tmdb.org/t/p/w342/abc123.jpg'
 */
export function buildImageUrl<K extends ImageKind>(
  imageBaseUrl: string,
  rawPath: string | null | undefined,
  kind: K,
  size: ImageSizeMap[K],
): string | null {
  if (!rawPath) return null;
  const sizeSegment = (IMAGE_SIZES[kind] as Record<string, string>)[size as string];
  // Guarantee a single slash boundary regardless of trailing slashes in base URL.
  const base = imageBaseUrl.replace(/\/+$/, '');
  const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  return `${base}/${sizeSegment}${path}`;
}
