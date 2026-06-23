import { Routes } from '@angular/router';

export const ANIME_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./anime-browse/anime-browse.component').then(m => m.AnimeBrowseComponent)
  },
  {
    path: ':id',
    loadComponent: () => import('./anime-details/anime-details.component').then(m => m.AnimeDetailsComponent),
    title: 'Watch Anime | CineVault'
  }
];
