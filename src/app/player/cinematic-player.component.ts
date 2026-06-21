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
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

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
  imports: [],
  templateUrl: './cinematic-player.component.html',
  styleUrl: './cinematic-player.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [HlsEngineService],
})
export class CinematicPlayerComponent implements AfterViewInit, OnDestroy {
  @ViewChild('videoEl') private videoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('playerRoot') private playerRootRef!: ElementRef<HTMLDivElement>;
  @ViewChild('seekInput') private seekInputRef!: ElementRef<HTMLInputElement>;

  // ── Inputs ─────────────────────────────────────────────────────────────────
  @Input({ required: true }) src!: string;
  @Input() poster?: string;
  @Input() subtitleTracks: SubtitleTrack[] = [];
  @Input() autoplay = false;

  // ── DI ─────────────────────────────────────────────────────────────────────
  private readonly hlsEngine = inject(HlsEngineService);
  private readonly platformId = inject(PLATFORM_ID);

  // ── Signals (UI state) ─────────────────────────────────────────────────────
  readonly isPlaying = signal(false);
  readonly currentTime = signal(0);
  readonly duration = signal(0);
  readonly bufferedPercent = signal(0);
  readonly volume = signal(1);
  readonly isMuted = signal(false);
  readonly isFullscreen = signal(false);
  readonly isBuffering = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly controlsVisible = signal(true);
  readonly qualityLevels = signal<QualityLevel[]>([]);

  // ── Computed ───────────────────────────────────────────────────────────────
  readonly progressPercent = computed(() =>
    this.duration() > 0
      ? Math.min(100, (this.currentTime() / this.duration()) * 100)
      : 0,
  );
  readonly currentTimeLabel = computed(() => this.formatTime(this.currentTime()));
  readonly durationLabel = computed(() => this.formatTime(this.duration()));

  // ── Internal ───────────────────────────────────────────────────────────────
  private isDragging = false;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;
  /** Native event listener teardown fns accumulated so they can all be removed in ngOnDestroy. */
  private readonly cleanups: Array<() => void> = [];

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.wireVideoEvents();
    this.hlsEngine.attach(this.videoEl, this.src, {
      onError: (msg) => this.errorMessage.set(msg),
      onQualityLevelsLoaded: (levels) => this.qualityLevels.set(levels),
    });
    if (this.autoplay) this.attemptAutoplay();
  }

  ngOnDestroy(): void {
    // ── MANDATORY ── never skip or make conditional ─────────────────────────
    this.hlsEngine.destroy();
    // ── Cleanup native listeners & timer ───────────────────────────────────
    this.cleanups.forEach((fn) => fn());
    if (this.hideTimer) clearTimeout(this.hideTimer);
  }

  // ── Control actions (called from template) ─────────────────────────────────

  togglePlay(): void {
    if (this.errorMessage()) return;
    this.isPlaying() ? this.videoEl.pause() : this.videoEl.play().catch(() => {});
  }

  skip(seconds: number): void {
    this.videoEl.currentTime = Math.max(
      0,
      Math.min(this.videoEl.duration || 0, this.videoEl.currentTime + seconds),
    );
  }

  // ── Seek bar scrubbing ────────────────────────────────────────────────────

  /** Called on the seek input's native `input` event while the user drags. */
  onSeekInput(event: Event): void {
    this.isDragging = true;
    const value = parseFloat((event.target as HTMLInputElement).value);
    // Update the visual position immediately without seeking the video,
    // so the scrub handle moves smoothly regardless of playback lag.
    this.currentTime.set((value / 100) * this.duration());
  }

  /** Called on `change` event — commits the seek when the user releases. */
  onSeekCommit(event: Event): void {
    const value = parseFloat((event.target as HTMLInputElement).value);
    this.videoEl.currentTime = (value / 100) * this.duration();
    this.isDragging = false;
  }

  // ── Volume ────────────────────────────────────────────────────────────────

  onVolumeInput(event: Event): void {
    const value = parseFloat((event.target as HTMLInputElement).value);
    this.videoEl.volume = value;
    this.videoEl.muted = value === 0;
    this.volume.set(value);
    this.isMuted.set(value === 0);
  }

  toggleMute(): void {
    const muted = !this.videoEl.muted;
    this.videoEl.muted = muted;
    this.isMuted.set(muted);
    // If un-muting from a zero volume, restore a sensible level
    if (!muted && this.videoEl.volume === 0) {
      this.videoEl.volume = 0.5;
      this.volume.set(0.5);
    }
  }

  // ── Fullscreen ────────────────────────────────────────────────────────────

  toggleFullscreen(): void {
    const root = this.playerRootRef.nativeElement;
    if (!document.fullscreenElement) {
      root.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  // ── Mouse activity / controls auto-hide ───────────────────────────────────

  @HostListener('mousemove')
  @HostListener('touchstart')
  onActivity(): void {
    this.showControls();
  }

  @HostListener('mouseleave')
  onLeave(): void {
    if (this.isPlaying()) this.scheduleHide(0);
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  private get videoEl(): HTMLVideoElement {
    return this.videoRef.nativeElement;
  }

  private wireVideoEvents(): void {
    const v = this.videoEl;

    const on = <K extends keyof HTMLVideoElementEventMap>(
      el: HTMLVideoElement | Document,
      type: K,
      handler: (e: HTMLVideoElementEventMap[K]) => void,
    ) => {
      (el as HTMLVideoElement).addEventListener(type, handler as EventListener);
      this.cleanups.push(() =>
        (el as HTMLVideoElement).removeEventListener(type, handler as EventListener),
      );
    };

    on(v, 'play',        () => this.isPlaying.set(true));
    on(v, 'pause',       () => { this.isPlaying.set(false); this.showControls(); });
    on(v, 'ended',       () => { this.isPlaying.set(false); this.showControls(); });
    on(v, 'waiting',     () => this.isBuffering.set(true));
    on(v, 'playing',     () => this.isBuffering.set(false));
    on(v, 'canplay',     () => this.isBuffering.set(false));

    on(v, 'durationchange', () => {
      if (isFinite(v.duration)) this.duration.set(v.duration);
    });

    on(v, 'timeupdate', () => {
      // Suppress position updates while the user is actively scrubbing the
      // seek bar — otherwise the scrub handle fights the real playback position.
      if (!this.isDragging) this.currentTime.set(v.currentTime);
    });

    on(v, 'volumechange', () => {
      this.volume.set(v.volume);
      this.isMuted.set(v.muted);
    });

    on(v, 'progress', () => {
      if (!v.buffered.length || !v.duration) return;
      const buffered = v.buffered.end(v.buffered.length - 1);
      this.bufferedPercent.set((buffered / v.duration) * 100);
    });

    on(v, 'error', () => {
      const code = v.error?.code ?? 0;
      this.errorMessage.set(`Media error (code ${code}) — the stream could not be loaded.`);
    });

    // Track fullscreen changes on the document so the signal reflects
    // browser-native fullscreen exits (e.g. pressing Esc).
    const fsHandler = () => this.isFullscreen.set(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', fsHandler);
    this.cleanups.push(() => document.removeEventListener('fullscreenchange', fsHandler));
  }

  private async attemptAutoplay(): Promise<void> {
    try {
      await this.videoEl.play();
    } catch {
      // Browser policy blocked autoplay — fail gracefully into paused state.
      // Per spec: do NOT surface this as an error; it's expected browser behaviour.
      this.isPlaying.set(false);
    }
  }

  private showControls(): void {
    this.controlsVisible.set(true);
    if (this.hideTimer) clearTimeout(this.hideTimer);
    if (this.isPlaying()) this.scheduleHide(3000);
  }

  private scheduleHide(delay: number): void {
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => {
      if (this.isPlaying()) this.controlsVisible.set(false);
    }, delay);
  }

  private formatTime(seconds: number): string {
    if (!isFinite(seconds) || seconds < 0) return '0:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
  }
}
