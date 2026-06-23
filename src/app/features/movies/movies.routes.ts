import { Routes } from '@angular/router';

export const MOVIE_ROUTES: Routes = [
  {
    path: '',
    // Placeholder for movie browse logic
    loadComponent: () => import('./movie-browse/movie-browse.component').then(m => m.MovieBrowseComponent)
  },
  {
    path: ':id',
    loadComponent: () => import('./movie-details/movie-details.component').then(m => m.MovieDetailsComponent),
    title: 'Watch Movie | CineVault'
  }
];
