import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

import { MediaStoreService } from '../../../core/services/media-store.service';
import { MediaCategory } from '../../../core/models/media.model';
import { TmdbImagePipe } from '../../../shared/pipes/tmdb-image.pipe';
import { RuntimeFormatPipe } from '../../../shared/pipes/runtime-format.pipe';
import { SeasonEpisodeSelectorComponent } from './components/season-episode-selector/season-episode-selector.component';
import { Episode } from '../../../core/models/season-episode.model';

@Component({
  selector: 'app-tv-details',
  standalone: true,
  imports: [CommonModule, SeasonEpisodeSelectorComponent],
  templateUrl: './tv-details.component.html',
  styleUrl: './tv-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TvDetailsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly mediaStore = inject(MediaStoreService);

  readonly series = this.mediaStore.currentDetail;
  readonly isLoading = this.mediaStore.isLoading;
  readonly error = this.mediaStore.error;

  readonly selectedEpisode = signal<Episode | null>(null);
  readonly selectedEpisodeId = signal<number | null>(null);

  // Issue 1.5 Handle "Streaming coming soon" state
  readonly showComingSoon = signal(false);

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      // Determine if it's Anime or TV based on route data or path
      // The user mentioned anime route file exists separately, so we check category.
      const isAnime = this.route.snapshot.data['category'] === MediaCategory.Anime;
      this.mediaStore.loadDetails(isAnime ? MediaCategory.Anime : MediaCategory.TvSeries, id);
    }
  }

  onEpisodeSelected(episode: Episode): void {
    this.selectedEpisode.set(episode);
    this.selectedEpisodeId.set(episode.id);
  }

  async onWatchNow(): Promise<void> {
    const item = this.series();
    if (!item) return;

    const ep = this.selectedEpisode();
    // Default to S1 E1 if no episode selected
    const s = ep?.seasonNumber ?? 1;
    const e = ep?.episodeNumber ?? 1;

    await this.mediaStore.loadStream('tv', item.id, s, e);
    this.router.navigate(['/watch', 'tv', item.id, s, e]);
  }
}
