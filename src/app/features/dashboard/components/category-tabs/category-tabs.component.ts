import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { TitleCasePipe } from '@angular/common';

import { MediaCategory } from '../../../../core/models/media.model';

@Component({
  selector: 'app-category-tabs',
  standalone: true,
  imports: [TitleCasePipe],
  template: `
    <div class="cv-tabs" role="tablist">
      @for (cat of categories; track cat) {
        <button 
          role="tab"
          type="button"
          class="cv-tab"
          [class.cv-tab--active]="active === cat"
          [attr.aria-selected]="active === cat"
          (click)="select(cat)"
        >
          {{ cat | titlecase }}
        </button>
      }
    </div>
  `,
  styles: [`
    .cv-tabs {
      display: flex;
      gap: 12px;
      padding: 4px;
      background: var(--cv-obsidian-900);
      border: 1px solid var(--cv-glass-border);
      border-radius: 999px;
      width: fit-content;
    }

    .cv-tab {
      padding: 10px 24px;
      border-radius: 999px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--cv-bone-300);
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      font-family: inherit;

      &:hover {
        color: var(--cv-bone-100);
        background: rgba(243, 236, 230, 0.05);
      }

      &.cv-tab--active {
        background: var(--cv-crimson-600);
        border-color: var(--cv-crimson-500);
        color: var(--cv-bone-100);
        box-shadow: 0 4px 12px rgba(140, 18, 38, 0.3);
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CategoryTabsComponent {
  @Input({ required: true }) active!: MediaCategory;
  @Output() activeChange = new EventEmitter<MediaCategory>();

  readonly categories = [MediaCategory.Movie, MediaCategory.TvSeries, MediaCategory.Anime];

  select(cat: MediaCategory): void {
    if (this.active !== cat) {
      this.activeChange.emit(cat);
    }
  }
}
