import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { TMDB_CONFIG, TmdbConfig } from './core/config/tmdb.config';
import { tmdbAuthInterceptor } from './core/interceptors/tmdb-auth.interceptor';

const tmdbConfig: TmdbConfig = {
  apiBaseUrl: 'https://api.themoviedb.org/3',
  imageBaseUrl: 'https://image.tmdb.org/t/p',
  // Recommended to store this in an environment file in actual production
  bearerToken: 'YOUR_TMDB_BEARER_TOKEN_HERE',
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([tmdbAuthInterceptor])),
    {
      provide: TMDB_CONFIG,
      useValue: tmdbConfig,
    },
  ],
};
