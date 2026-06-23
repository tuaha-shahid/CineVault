import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { TMDB_CONFIG, TmdbConfig } from './core/config/tmdb.config';
import { tmdbAuthInterceptor } from './core/interceptors/tmdb-auth.interceptor';

const tmdbConfig: TmdbConfig = {
  apiBaseUrl: 'https://api.themoviedb.org/3',
  imageBaseUrl: 'https://image.tmdb.org/t/p',
  apiKey: '627224b323b75e37150d1f48ac2ba2e2',
  defaultLanguage: 'en-US',
  streamBaseUrl: 'https://backend-cine-vault.vercel.app/api/stream',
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
