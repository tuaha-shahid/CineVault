import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  Input,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';

import { MediaStoreService } from '../core/services/media-store.service';
import { HlsEngineService } from './services/hls-engine.service';
import { QualityLevel, SubtitleTrack } from './models/player-state.model';

/**
 * CinematicPlayerComponent — fully custom HTML5 / HLS video player.
 *
 * Key design decisions:
 * - `HlsEngineService` provided at component level → every instance gets its
 *   own isolated hls.js engine (never a shared singleton).
 * - Angular Signals for ALL UI state; ChangeDetectionStrategy.OnPush.
 * - Native video `controls` attribute is NEVER set; all chrome is suppressed.
 * - `ngOnDestroy` unconditionally calls `hlsEngine.destroy()` — required to
 *   release hls.js workers and MediaSource buffers and prevent memory leaks.
 */
@Component({
  selector: 'app-cinematic-player',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cinematic-player.component.html',
  styleUrl: './cinematic-player.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [HlsEngineService],
})
export class CinematicPlayerComponent implements OnInit, OnDestroy {
  // ── Inputs ─────────────────────────────────────────────────────────────────
  @Input({ required: true }) src!: string;
  @Input() poster?: string;
  @Input() subtitleTracks: SubtitleTrack[] = [];
  @Input() autoplay = false;

  readonly activeSourceIndex = signal(0);

  // ── DI ─────────────────────────────────────────────────────────────────────
  private readonly hlsEngine = inject(HlsEngineService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly mediaStore = inject(MediaStoreService);
  private readonly route = inject(ActivatedRoute);

  // ── Signals (UI state) ─────────────────────────────────────────────────────
  readonly isLoadingStream = signal(false);
  readonly errorMessage = signal<string | null>(null);

  // ── Computed ───────────────────────────────────────────────────────────────
  readonly currentStream = this.mediaStore.currentStream;
  readonly safeStreamUrl = computed(() => {
    const stream = this.currentStream();
    const source = stream?.allSources?.[this.activeSourceIndex()]?.url || stream?.streamUrl;
    return source ? this.sanitizer.bypassSecurityTrustResourceUrl(source) : null;
  });

  readonly isEmbedMode = computed(() => !!this.currentStream());
  readonly allSources = computed(() => this.currentStream()?.allSources || []);

  // ── Internal ───────────────────────────────────────────────────────────────
  /** Native event listener teardown fns accumulated so they can all be removed in ngOnDestroy. */
  private readonly cleanups: Array<() => void> = [];

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  ngOnInit(): void {
    // Reset state before loading new route params
    this.activeSourceIndex.set(0);
    this.errorMessage.set(null);

    // Extract stream info from URL parameters
    this.route.paramMap.subscribe(params => {
      const type = params.get('type');
      const id = params.get('id');
      const s = params.get('season');
      const e = params.get('episode');

      if (type && id) {
        const mediaType = type === 'movie' ? 'movie' : 'tv';
        const tmdbId = Number(id);
        const season = s ? Number(s) : 1;
        const episode = e ? Number(e) : 1;

        // Force remount cycle
        this.isLoadingStream.set(true);
        this.mediaStore.loadStream(mediaType, tmdbId, season, episode).then(() => {
          // Small delay to ensure DOM unmount is processed before re-mount
          setTimeout(() => this.isLoadingStream.set(false), 100);
        });
      }
    });
  }

  ngOnDestroy(): void {
    // ── MANDATORY ── never skip or make conditional ─────────────────────────
    this.hlsEngine.destroy();
    // ── Cleanup native listeners ───────────────────────────────────────────
    this.cleanups.forEach((fn) => fn());
  }

  // ── Control actions (called from template) ─────────────────────────────────

  switchSource(url: string): void {
    const stream = this.currentStream();
    if (!stream) return;

    // Find index of the URL in allSources to keep activeSourceIndex in sync
    const index = stream.allSources?.findIndex((s: any) => s.url === url) ?? -1;
    if (index === -1 && stream.streamUrl !== url) return;

    this.isLoadingStream.set(true);
    // Explicitly null the URL to kill the previous iframe instance (memory flush)
    // We handle this via the isLoadingStream toggle which unmounts the iframe in the template
    
    this.activeSourceIndex.set(index !== -1 ? index : 0);
    
    // Toggle loading to force iframe remount on the new URL
    setTimeout(() => this.isLoadingStream.set(false), 100);
  }
}
