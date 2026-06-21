import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./features/dashboard/dashboard.routes').then(m => m.DASHBOARD_ROUTES)
  },
  {
    path: 'player-demo',
    loadComponent: () => import('./player/cinematic-player.component').then(m => m.CinematicPlayerComponent),
    title: 'HLS Player Demo | CineVault'
  },
  {
    path: 'about',
    loadComponent: () => import('./features/static-pages/about/about.component').then(m => m.AboutComponent),
    title: 'About | CineVault'
  },
  {
    path: 'contact',
    loadComponent: () => import('./features/static-pages/contact/contact.component').then(m => m.ContactComponent),
    title: 'Contact | CineVault'
  }
];
