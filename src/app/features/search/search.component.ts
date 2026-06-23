import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MediaStoreService } from '../../core/services/media-store.service';
import { MediaCardComponent } from '../../shared/components/media-card/media-card.component';
import { PaginationControlsComponent } from '../../shared/components/pagination-controls/pagination-controls.component';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule, MediaCardComponent, PaginationControlsComponent],
  template: `
    <div class="cv-search-page">
      <header class="cv-search-header">
        <h1 class="cv-search-title">Search Results</h1>
        <p class="cv-search-subtitle" *ngIf="lastQuery()">
          Showing matches for "<span class="cv-query-text">{{ lastQuery() }}</span>"
        </p>
      </header>

      <div class="cv-search-content">
        <!-- Error State -->
        <div class="cv-error" *ngIf="error()">{{ error() }}</div>

        <!-- Results Grid -->
        <div class="cv-media-grid" *ngIf="results() as data">
          <app-media-card 
            *ngFor="let item of data.results" 
            [item]="item"
          />
        </div>

        <!-- No Results -->
        <div class="cv-no-results" *ngIf="!isLoading() && results()?.results?.length === 0">
          <div class="cv-no-results-icon">
             <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
               <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" stroke-linecap="round"></path>
             </svg>
          </div>
          <h3>No matches found</h3>
          <p>Try searching for something else, like "Batman" or "The Witcher".</p>
        </div>

        <!-- Pagination -->
        <app-pagination-controls 
          *ngIf="results() as data"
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
    .cv-search-page {
      padding: 140px 6% 60px;
      min-height: 100vh;
      background: var(--cv-obsidian-950);
    }

    .cv-search-header {
      margin-bottom: 48px;
    }

    .cv-search-title {
      font-size: 2.5rem;
      font-weight: 800;
      margin-bottom: 8px;
      color: white;
    }

    .cv-search-subtitle {
      color: var(--cv-bone-400);
      font-size: 1.1rem;
    }

    .cv-query-text {
      color: var(--cv-crimson-400);
      font-weight: 700;
    }

    .cv-media-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 24px;
      margin-bottom: 48px;
    }

    .cv-no-results {
      text-align: center;
      padding: 80px 0;
      color: var(--cv-bone-400);

      .cv-no-results-icon {
        width: 64px;
        height: 64px;
        margin: 0 auto 24px;
        opacity: 0.2;
        svg { width: 100%; height: 100%; }
      }

      h3 {
        color: white;
        font-size: 1.5rem;
        margin-bottom: 8px;
      }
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
      .cv-search-title { font-size: 2rem; }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchComponent implements OnInit {
  private readonly mediaStore = inject(MediaStoreService);

  readonly results = this.mediaStore.searchResults;
  readonly isLoading = this.mediaStore.isLoading;
  readonly error = this.mediaStore.error;
  readonly lastQuery = this.mediaStore.currentSearchQuery;

  ngOnInit(): void {
    // Initial display if results already exist
    // Otherwise it waits for Navbar triggers
  }

  onPageChange(page: number): void {
    const query = this.lastQuery();
    if (query) {
      this.mediaStore.search(query, page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}
