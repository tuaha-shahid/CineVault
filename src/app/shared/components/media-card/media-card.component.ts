import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DecimalPipe, DatePipe } from '@angular/common';

import { MediaItem } from '../../../core/models/media.model';
import { TmdbImagePipe } from '../../pipes/tmdb-image.pipe';

@Component({
  selector: 'app-media-card',
  standalone: true,
  imports: [RouterLink, TmdbImagePipe, DecimalPipe, DatePipe],
  template: `
    <a [routerLink]="['/', item.category, item.id]" class="cv-card" cvStaggerItem>
      <!-- Poster -->
      <div class="cv-poster-wrap">
        <img 
          [src]="item.posterUrl | cvImage:'poster':'md'" 
          [alt]="item.title"
          class="cv-poster"
          loading="lazy"
        />
        
        <!-- Rating Badge -->
        <div class="cv-rating">
          <svg class="cv-star" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
          </svg>
          <span>{{ item.voteAverage | number:'1.1-1' }}</span>
        </div>

        <!-- Hover Overlay -->
        <div class="cv-overlay">
          <div class="cv-play-btn">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </div>
        </div>
      </div>

      <!-- Info -->
      <div class="cv-info">
        <h4 class="cv-card-title">{{ item.title }}</h4>
        <div class="cv-card-meta">
          <span>{{ item.releaseDate | date:'yyyy' }}</span>
          <span class="cv-card-cat">{{ item.category }}</span>
        </div>
      </div>
    </a>
  `,
  styles: [`
    :host { display: block; }
    
    .cv-card {
      display: flex;
      flex-direction: column;
      gap: 12px;
      text-decoration: none;
      transition: transform 0.3s ease;
      
      &:hover {
        transform: translateY(-8px);
        
        .cv-overlay { opacity: 1; }
        .cv-play-btn { transform: scale(1); }
        .cv-poster { filter: brightness(0.7); }
      }
    }

    .cv-poster-wrap {
      position: relative;
      aspect-ratio: 2/3;
      border-radius: 12px;
      overflow: hidden;
      background: var(--cv-obsidian-900);
      border: 1px solid var(--cv-glass-border);
    }

    .cv-poster {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: filter 0.3s ease;
    }

    .cv-rating {
      position: absolute;
      top: 12px;
      right: 12px;
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 4px 8px;
      background: rgba(10, 8, 8, 0.8);
      backdrop-filter: blur(8px);
      border-radius: 6px;
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--cv-gold-400);

      .cv-star { width: 14px; height: 14px; }
    }

    .cv-overlay {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(0,0,0,0.2);
      opacity: 0;
      transition: opacity 0.3s ease;
    }

    .cv-play-btn {
      width: 56px;
      height: 56px;
      background: var(--cv-crimson-600);
      color: white;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      transform: scale(0.8);
      transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      box-shadow: 0 8px 16px rgba(140, 18, 38, 0.4);

      svg { width: 24px; height: 24px; margin-left: 4px; }
    }

    .cv-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .cv-card-title {
      font-size: 1rem;
      font-weight: 600;
      color: var(--cv-bone-100);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin: 0;
    }

    .cv-card-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.85rem;
      color: var(--cv-bone-300);
      
      .cv-card-cat {
        text-transform: capitalize;
        opacity: 0.6;
        &::before { content: '•'; margin-right: 8px; }
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MediaCardComponent {
  @Input({ required: true }) item!: MediaItem;
}
