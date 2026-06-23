/**
 * Maps documented TMDB status_code values to user-friendly messages.
 * See: https://developer.themoviedb.org/docs/errors
 *
 * Raw TMDB phrasing is never exposed to end users.
 */
const TMDB_ERROR_MAP: Record<number, string> = {
  6:  'Invalid or missing ID.',
  7:  'Invalid API key — check your TMDB credentials.',
  25: 'Too many requests — please wait a moment and try again.',
  34: 'The requested title could not be found.',
  46: 'TMDB is temporarily unavailable. Try again shortly.',
};

/**
 * Resolves a TMDB `status_code` into a user-facing message.
 * Falls back to the raw `status_message` from TMDB if the code is unmapped,
 * or to a generic message if neither is available.
 */
export function resolveTmdbError(statusCode?: number, rawMessage?: string): string {
  if (statusCode !== undefined && TMDB_ERROR_MAP[statusCode]) {
    return TMDB_ERROR_MAP[statusCode];
  }
  return rawMessage ?? 'An unexpected error occurred while fetching data.';
}
