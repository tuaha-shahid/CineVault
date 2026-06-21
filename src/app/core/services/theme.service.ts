import { Injectable, signal, effect } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  readonly theme = signal<'dark' | 'light'>('dark');

  constructor() {
    // 1. Initial hydration from localStorage or system preference
    const saved = localStorage.getItem('cv-theme');
    if (saved === 'light' || saved === 'dark') {
      this.theme.set(saved);
    } else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
      this.theme.set('light');
    }

    // 2. Synchronize DOM and LocalStorage on every signal change
    effect(() => {
      const current = this.theme();
      localStorage.setItem('cv-theme', current);
      
      if (current === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
    });
  }

  toggleTheme(): void {
    this.theme.update(t => t === 'dark' ? 'light' : 'dark');
  }
}
