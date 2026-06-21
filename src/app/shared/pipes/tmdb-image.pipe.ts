import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'cvImage',
  standalone: true
})
export class TmdbImagePipe implements PipeTransform {
  transform(path: string | null | undefined, type: 'poster' | 'backdrop' | 'profile', size: 'sm' | 'md' | 'lg' | 'original' = 'md'): string {
    if (!path) return '';
    // Minimal stub: just a placeholder TMDB URL since we're assuming this exists.
    return `https://image.tmdb.org/t/p/w500${path}`;
  }
}
