import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  inject,
  signal,
} from '@angular/core';

import { MediaStoreService } from '../../../../../core/services/media-store.service';
import { Season, Episode } from '../../../../../core/models/season-episode.model';
import { TmdbImagePipe } from '../../../../../shared/pipes/tmdb-image.pipe';
import { RuntimeFormatPipe } from '../../../../../shared/pipes/runtime-format.pipe';
import { GsapStaggerGridDirective } from '../../../../../shared/directives/gsap-stagger-grid.directive';

@Component({
  selector: 'app-season-episode-selector',
  standalone: true,
  imports: [
    TmdbImagePipe,
    RuntimeFormatPipe,
    GsapStaggerGridDirective,
  ],
  templateUrl: './season-episode-selector.component.html',
  styleUrl: './season-episode-selector.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeasonEpisodeSelectorComponent implements OnInit {
  // ── Inputs ─────────────────────────────────────────────────────────────────
  @Input({ required: true }) tvId!: number;
  @Input({ required: true }) seasons: Season[] = [];

  // ── Outputs ────────────────────────────────────────────────────────────────
  @Output() episodeSelected = new EventEmitter<number>();

  // ── DI ─────────────────────────────────────────────────────────────────────
  private readonly mediaStore = inject(MediaStoreService);

  // ── Signals (UI state) ─────────────────────────────────────────────────────
  readonly activeSeasonNumber = signal<number | null>(null);
  readonly episodes = signal<Episode[]>([]);
  readonly isLoadingEpisodes = signal<boolean>(false);
  readonly selectedEpisodeId = signal<number | null>(null);

  // We define an array of dummy instances purely to render skeletons
  // of the same count as the requested season or a default of 10.
  readonly skeletonItems = signal<number[]>([]);

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  ngOnInit(): void {
    if (this.seasons?.length > 0) {
      // Auto-select the first season unconditionally
      this.selectSeason(this.seasons[0]);
    }
  }

  // ── Actions ────────────────────────────────────────────────────────────────

  async selectSeason(season: Season): Promise<void> {
    const currentSeason = this.activeSeasonNumber();
    if (currentSeason === season.seasonNumber) {
      return; // Already selected
    }

    // Immediately update tab state + clear previous episodes
    this.activeSeasonNumber.set(season.seasonNumber);
    this.episodes.set([]);
    this.isLoadingEpisodes.set(true);

    // Setup skeletons based on season.episodeCount (or fallback)
    const count = season.episodeCount > 0 ? season.episodeCount : 10;
    this.skeletonItems.set(Array.from({ length: Math.min(count, 30) }, (_, i) => i));

    try {
      // Lazy fetch from the store
      const loadedEpisodes = await this.mediaStore.loadSeasonEpisodes(
        this.tvId,
        season.seasonNumber,
      );
      this.episodes.set(loadedEpisodes);
    } catch (err) {
       this.episodes.set([]);
    } finally {
      this.isLoadingEpisodes.set(false);
    }
  }

  selectEpisode(episode: Episode): void {
    this.selectedEpisodeId.set(episode.id);
    this.episodeSelected.emit(episode.id);
  }
}
