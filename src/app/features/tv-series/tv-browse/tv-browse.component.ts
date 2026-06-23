import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MediaStoreService } from '../../../core/services/media-store.service';
import { MediaCardComponent } from '../../../shared/components/media-card/media-card.component';
import { PaginationControlsComponent } from '../../../shared/components/pagination-controls/pagination-controls.component';

@Component({
  selector: 'app-tv-browse',
  standalone: true,
  imports: [CommonModule, MediaCardComponent, PaginationControlsComponent],
  template: `
    <div class="cv-browse-page">
      <header class="cv-browse-header">
        <h1 class="cv-browse-title">TV Series</h1>
        <p class="cv-browse-subtitle">Discover the thrill of episodic storytelling.</p>
      </header>

      <div class="cv-browse-content">
        <!-- Error State -->
        <div class="cv-error" *ngIf="error()">{{ error() }}</div>

        <!-- Media Grid -->
        <div class="cv-media-grid" *ngIf="series() as data">
          <app-media-card 
            *ngFor="let item of data.results" 
            [item]="item"
          />
        </div>

        <!-- Empty State -->
        <div class="cv-no-results" *ngIf="!isLoading() && series()?.results?.length === 0">
          No TV series found.
        </div>

        <!-- Pagination -->
        <app-pagination-controls 
          *ngIf="series() as data"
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
export class TvBrowseComponent implements OnInit {
  private readonly mediaStore = inject(MediaStoreService);

  readonly series = this.mediaStore.tvSeries;
  readonly isLoading = this.mediaStore.isLoading;
  readonly error = this.mediaStore.error;

  ngOnInit(): void {
    if (!this.series()) {
      this.mediaStore.loadTvSeries(1);
    }
  }

  onPageChange(page: number): void {
    this.mediaStore.loadTvSeries(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
