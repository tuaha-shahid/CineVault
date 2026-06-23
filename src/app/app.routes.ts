import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./features/dashboard/dashboard.routes').then(m => m.DASHBOARD_ROUTES)
  },
  {
    path: 'movie',
    loadChildren: () => import('./features/movies/movies.routes').then(m => m.MOVIE_ROUTES)
  },
  {
    path: 'tv',
    loadChildren: () => import('./features/tv-series/tv.routes').then(m => m.TV_ROUTES)
  },
  {
    path: 'anime',
    loadChildren: () => import('./features/anime/anime.routes').then(m => m.ANIME_ROUTES)
  },
  {
    path: 'watch/:type/:id',
    loadComponent: () => import('./player/cinematic-player.component').then(m => m.CinematicPlayerComponent),
    title: 'Watching | CineVault',
  },
  {
    path: 'watch/:type/:id/:season/:episode',
    loadComponent: () => import('./player/cinematic-player.component').then(m => m.CinematicPlayerComponent),
    title: 'Watching | CineVault',
  },
  {
    path: 'terms',
    loadComponent: () => import('./features/terms/terms.component').then(m => m.TermsComponent),
    title: 'Terms & Privacy | CineVault'
  },
  {
    path: 'about',
    loadComponent: () => import('./features/static-pages/about/about.component').then(m => m.AboutComponent),
    title: 'About | CineVault'
  },
  {
    path: 'search',
    loadComponent: () => import('./features/search/search.component').then(m => m.SearchComponent),
    title: 'Search Results | CineVault'
  },
  {
    path: 'contact',
    loadComponent: () => import('./features/static-pages/contact/contact.component').then(m => m.ContactComponent),
    title: 'Contact | CineVault'
  }
];
