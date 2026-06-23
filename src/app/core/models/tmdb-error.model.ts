/**
 * Raw TMDB error response body shape.
 * TMDB returns this JSON body alongside HTTP 4xx/5xx responses.
 */
export interface TmdbErrorResponse {
  status_code: number;
  status_message: string;
  success?: boolean;
}
