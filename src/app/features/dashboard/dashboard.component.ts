import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MediaStoreService } from '../../core/services/media-store.service';
import { MediaCategory } from '../../core/models/media.model';
import { HeroSliderComponent } from './components/hero-slider/hero-slider.component';
import { CategoryTabsComponent } from './components/category-tabs/category-tabs.component';
import { MediaGridRowComponent } from './components/media-grid-row/media-grid-row.component';
import { GsapFadeInDirective } from '../../shared/directives/gsap-fade-in.directive';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    HeroSliderComponent,
    CategoryTabsComponent,
    MediaGridRowComponent,
    GsapFadeInDirective
  ],
  template: `
    <div class="cv-dashboard">
      
      <!-- Loading Overlay -->
      <div class="cv-loader" *ngIf="isLoading()">
        <div class="cv-shimmer-bar"></div>
      </div>

      <!-- Hero Slider (Trending Top 6) -->
      @if (trending().length >= 6) {
        <app-hero-slider [items]="trendingItems()" />
      }

      <div class="cv-container">
        <!-- Category Explorer -->
        <div class="cv-explorer-header" cvFadeIn [cvFadeInDelay]="0.6">
          <app-category-tabs 
            [active]="activeCategory()" 
            (activeChange)="onCategoryChange($event)" 
          />
        </div>

        <div class="cv-row-stack">
          <!-- Dynamic Category Row -->
          <app-media-grid-row 
            [title]="activeCategoryTitle()" 
            [items]="activeCategoryItems()" 
          />

          <!-- Global Trending Row -->
          <app-media-grid-row 
            title="Trending This Week" 
            [items]="trending()" 
          />
        </div>

      </div>
    </div>
  `,
  styles: [`
    .cv-dashboard {
      min-height: 100vh;
      background: var(--cv-obsidian-950);
      padding-bottom: 80px;
    }

    .cv-container {
      max-width: 1400px;
      margin: 0 auto;
      padding: 40px 4%;
      display: flex;
      flex-direction: column;
      gap: 64px;
    }

    .cv-explorer-header {
      display: flex;
      justify-content: center;
      margin-bottom: -16px;
    }

    .cv-row-stack {
      display: flex;
      flex-direction: column;
      gap: 80px;
    }

    .cv-loader {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 3px;
      z-index: 1000;
      background: var(--cv-obsidian-800);
      overflow: hidden;

      .cv-shimmer-bar {
        width: 40%;
        height: 100%;
        background: var(--cv-crimson-600);
        box-shadow: 0 0 10px var(--cv-crimson-600);
        animation: shimmer 1.5s infinite linear;
      }
    }

    @keyframes shimmer {
      from { transform: translateX(-100%); }
      to { transform: translateX(250%); }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent implements OnInit {
  private readonly store = inject(MediaStoreService);

  readonly trending = this.store.trending;
  readonly movies = this.store.movies;
  readonly tvSeries = this.store.tvSeries;
  readonly anime = this.store.anime;
  readonly isLoading = this.store.isLoading;

  readonly activeCategory = signal<MediaCategory>(MediaCategory.Movie);
  
  // Computed derivations
  readonly trendingItems = () => this.trending().slice(0, 6);
  
  readonly activeCategoryTitle = () => {
    switch (this.activeCategory()) {
      case MediaCategory.Movie: return 'Popular Movies';
      case MediaCategory.TvSeries: return 'TV Series for You';
      case MediaCategory.Anime: return 'Top Anime';
    }
  };

  readonly activeCategoryItems = () => {
    switch (this.activeCategory()) {
      case MediaCategory.Movie: return this.movies()?.results ?? [];
      case MediaCategory.TvSeries: return this.tvSeries()?.results ?? [];
      case MediaCategory.Anime: return this.anime()?.results ?? [];
    }
  };

  ngOnInit(): void {
    // Initial fetch
    this.store.loadTrending('week');
    this.store.loadMovies(1);
  }

  onCategoryChange(cat: MediaCategory): void {
    this.activeCategory.set(cat);
    
    // Lazy fetch ONLY if empty
    switch (cat) {
      case MediaCategory.Movie:
        if (!this.movies()?.results.length) this.store.loadMovies(1);
        break;
      case MediaCategory.TvSeries:
        if (!this.tvSeries()?.results.length) this.store.loadTvSeries(1);
        break;
      case MediaCategory.Anime:
        if (!this.anime()?.results.length) this.store.loadAnime(1);
        break;
    }
  }
}
