import { Routes } from '@angular/router';

export const TV_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./tv-browse/tv-browse.component').then(m => m.TvBrowseComponent)
  },
  {
    path: ':id',
    loadComponent: () => import('./tv-details/tv-details.component').then(m => m.TvDetailsComponent),
    title: 'Watch TV Series | CineVault'
  }
];
