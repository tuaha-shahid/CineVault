import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-pagination-controls',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="cv-pagination" *ngIf="totalPages > 1">
      <button 
        class="cv-pag-btn" 
        [disabled]="currentPage === 1"
        (click)="onPageClick(currentPage - 1)"
        aria-label="Previous page"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M15 18l-6-6 6-6"/>
        </svg>
      </button>

      <div class="cv-pag-pages">
        <button 
          *ngFor="let p of visiblePages" 
          class="cv-pag-number"
          [class.is-active]="p === currentPage"
          (click)="onPageClick(p)"
        >
          {{ p }}
        </button>
      </div>

      <button 
        class="cv-pag-btn" 
        [disabled]="currentPage === totalPages"
        (click)="onPageClick(currentPage + 1)"
        aria-label="Next page"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 18l6-6-6-6"/>
        </svg>
      </button>

      <div class="cv-pag-info">
        Page {{ currentPage }} of {{ totalPages }}
      </div>
    </div>
  `,
  styleUrls: ['./pagination-controls.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PaginationControlsComponent {
  @Input() currentPage = 1;
  @Input() totalPages = 1;
  @Output() pageChange = new EventEmitter<number>();

  get visiblePages(): number[] {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, this.currentPage - 2);
    let end = Math.min(this.totalPages, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
        pages.push(i);
    }
    return pages;
  }

  onPageClick(page: number): void {
    if (page >= 1 && page <= this.totalPages && page !== this.currentPage) {
      this.pageChange.emit(page);
    }
  }
}
