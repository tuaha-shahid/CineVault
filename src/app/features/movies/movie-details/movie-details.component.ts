import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

import { MediaStoreService } from '../../../core/services/media-store.service';
import { MediaCategory } from '../../../core/models/media.model';
import { TmdbImagePipe } from '../../../shared/pipes/tmdb-image.pipe';
import { RuntimeFormatPipe } from '../../../shared/pipes/runtime-format.pipe';

@Component({
  selector: 'app-movie-details',
  standalone: true,
  imports: [CommonModule, RuntimeFormatPipe],
  templateUrl: './movie-details.component.html',
  styleUrl: './movie-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MovieDetailsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly mediaStore = inject(MediaStoreService);

  readonly movie = this.mediaStore.currentDetail;
  readonly isLoading = this.mediaStore.isLoading;
  readonly error = this.mediaStore.error;

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.mediaStore.loadDetails(MediaCategory.Movie, id);
    }
  }

  async onWatchNow(): Promise<void> {
    const item = this.movie();
    if (!item) return;

    await this.mediaStore.loadStream('movie', item.id);
    this.router.navigate(['/watch', 'movie', item.id]);
  }
}
