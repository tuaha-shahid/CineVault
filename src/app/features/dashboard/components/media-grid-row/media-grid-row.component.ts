import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { MediaItem } from '../../../../core/models/media.model';
import { MediaCardComponent } from '../../../../shared/components/media-card/media-card.component';
import { GsapStaggerGridDirective } from '../../../../shared/directives/gsap-stagger-grid.directive';

@Component({
  selector: 'app-media-grid-row',
  standalone: true,
  imports: [MediaCardComponent, GsapStaggerGridDirective],
  template: `
    <section class="cv-row">
      <div class="cv-row-header">
        <h2 class="cv-row-title">{{ title }}</h2>
      </div>

      <div class="cv-grid" cvStaggerGrid>
        @for (item of items; track item.id) {
          <app-media-card [item]="item" />
        }
      </div>
    </section>
  `,
  styles: [`
    .cv-row {
      display: flex;
      flex-direction: column;
      gap: 24px;
      width: 100%;
    }

    .cv-row-header {
      padding-left: 16px;
      border-left: 4px solid var(--cv-crimson-600);
    }

    .cv-row-title {
      font-size: 1.5rem;
      font-weight: 700;
      color: var(--cv-bone-100);
      margin: 0;
      letter-spacing: -0.02em;
    }

    .cv-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
      gap: 24px;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MediaGridRowComponent {
  @Input({ required: true }) title!: string;
  @Input({ required: true }) items: MediaItem[] = [];
}
