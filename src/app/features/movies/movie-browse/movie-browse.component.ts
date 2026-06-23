import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MediaStoreService } from '../../../core/services/media-store.service';
import { MediaCardComponent } from '../../../shared/components/media-card/media-card.component';
import { PaginationControlsComponent } from '../../../shared/components/pagination-controls/pagination-controls.component';

@Component({
  selector: 'app-movie-browse',
  standalone: true,
  imports: [CommonModule, MediaCardComponent, PaginationControlsComponent],
  template: `
    <div class="cv-browse-page">
      <header class="cv-browse-header">
        <h1 class="cv-browse-title">Movies</h1>
        <p class="cv-browse-subtitle">Explore our massive library of cinematic masterpieces.</p>
      </header>

      <div class="cv-browse-content">
        <!-- Error State -->
        <div class="cv-error" *ngIf="error()">{{ error() }}</div>

        <!-- Media Grid -->
        <div class="cv-media-grid" *ngIf="movies() as data">
          <app-media-card 
            *ngFor="let movie of data.results" 
            [item]="movie"
          />
        </div>

        <!-- Skeleton / Empty State -->
        <div class="cv-no-results" *ngIf="!isLoading() && movies()?.results?.length === 0">
          No movies found.
        </div>

        <!-- Pagination -->
        <app-pagination-controls 
          *ngIf="movies() as data"
          [currentPage]="data.page"
          [totalPages]="data.totalPages"
          (pageChange)="onPageChange($event)"
        />

        <!-- Loading Overlay -->
        <div class="cv-loading-overlay" *ngIf="isLoading()">
          <div class="cv-spinner"></div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .cv-browse-page {
      padding: 120px 6% 60px;
      min-height: 100vh;
      background: var(--cv-obsidian-950);
    }

    .cv-browse-header {
      margin-bottom: 48px;
    }

    .cv-browse-title {
      font-size: 3rem;
      font-weight: 800;
      margin-bottom: 12px;
      background: linear-gradient(to right, #fff, var(--cv-bone-400));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .cv-browse-subtitle {
      color: var(--cv-bone-400);
      font-size: 1.1rem;
      max-width: 600px;
    }

    .cv-media-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 24px;
      margin-bottom: 48px;
    }

    .cv-loading-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.3);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 100;
    }

    @media (max-width: 768px) {
      .cv-media-grid {
        grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
        gap: 16px;
      }
      .cv-browse-title { font-size: 2.2rem; }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MovieBrowseComponent implements OnInit {
  private readonly mediaStore = inject(MediaStoreService);

  readonly movies = this.mediaStore.movies;
  readonly isLoading = this.mediaStore.isLoading;
  readonly error = this.mediaStore.error;

  ngOnInit(): void {
    if (!this.movies()) {
      this.mediaStore.loadMovies(1);
    }
  }

  onPageChange(page: number): void {
    this.mediaStore.loadMovies(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
