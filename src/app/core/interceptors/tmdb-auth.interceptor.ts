import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpEvent } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { TMDB_CONFIG } from '../config/tmdb.config';

/**
 * Functional HTTP interceptor that attaches the TMDB v3 API Key
 * as a query parameter to every outgoing request whose URL starts 
 * with the configured TMDB API base URL.
 *
 * Requests to any other origin are passed through untouched.
 *
 * Register in `app.config.ts`:
 * ```ts
 * provideHttpClient(withInterceptors([tmdbAuthInterceptor]))
 * ```
 */
export const tmdbAuthInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> => {
  const config = inject(TMDB_CONFIG);

  // Only attach credentials to TMDB API calls; leave all other requests alone.
  if (!req.url.startsWith(config.apiBaseUrl)) {
    return next(req);
  }

  const authorizedReq = req.clone({
    params: req.params.set('api_key', config.apiKey)
  });

  return next(authorizedReq);
};
