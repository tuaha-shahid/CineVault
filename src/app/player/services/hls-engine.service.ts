import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import Hls from 'hls.js';

import { HlsEventCallbacks, QualityLevel } from '../models/player-state.model';

/**
 * HlsEngineService — owns the ENTIRE hls.js lifecycle.
 *
 * Architectural constraints:
 * - Provided at COMPONENT level only — each player instance gets its own
 *   isolated engine. Never provide this at root/app level.
 * - Zero UI knowledge: no DOM queries beyond the <video> element it receives.
 * - Handles three distinct attach cases (see `attach()`).
 * - Implements the standard hls.js fatal-error recovery ladder.
 * - `destroy()` MUST be called by the host component's ngOnDestroy() —
 *   unconditionally, never conditionally.
 */
@Injectable() // deliberately NOT `providedIn: 'root'`
export class HlsEngineService {
  private readonly platformId = inject(PLATFORM_ID);

  private hls: Hls | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private callbacks: HlsEventCallbacks | null = null;

  // ── Public API ─────────────────────────────────────────────────────────────

  /**
   * Attaches the engine to a video element and starts playback preparation.
   *
   * Three cases, handled in priority order:
   *
   * **Case A** — `.m3u8` URL + browser natively supports HLS (Safari):
   *   Sets `video.src` directly; hls.js is redundant overhead here.
   *
   * **Case B** — `.m3u8` URL + `Hls.isSupported()` is true (Chrome/FF/Edge):
   *   Instantiates hls.js, calls `loadSource` + `attachMedia`, wires events.
   *
   * **Case C** — Any other URL (plain `.mp4`, `blob://`, etc.):
   *   Sets `video.src` directly; HLS engine is not involved.
   *
   * @param video     - The native HTMLVideoElement to attach to.
   * @param url       - The stream URL (`.m3u8`, `.mp4`, or `blob://`).
   * @param callbacks - Component-provided event callbacks.
   */
  attach(
    video: HTMLVideoElement,
    url: string,
    callbacks: HlsEventCallbacks,
  ): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (!url) {
      callbacks.onError('No stream URL provided. Playback cannot start.');
      return;
    }

    this.videoEl = video;
    this.callbacks = callbacks;

    const isHls = url.includes('.m3u8');

    if (isHls) {
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        // ── Case A: Safari (native HLS) ──────────────────────────────────────
        video.src = url;
      } else if (Hls.isSupported()) {
        // ── Case B: Chrome / Firefox / Edge (hls.js MSE) ─────────────────────
        this.hls = new Hls({
          // Sensible defaults for a premium streaming UX
          maxBufferLength: 30,
          maxMaxBufferLength: 60,
          startLevel: -1, // auto quality initially
        });
        this.hls.loadSource(url);
        this.hls.attachMedia(video);
        this.wireHlsEvents();
      } else {
        // No HLS support at all — surface the error immediately
        callbacks.onError(
          'HLS playback is not supported in this browser and hls.js cannot be used.',
        );
      }
    } else {
      // ── Case C: Plain mp4 / blob:// ───────────────────────────────────────
      video.src = url;
    }
  }

  /**
   * Returns the available quality levels (populated after manifest is parsed).
   * Returns an empty array before `onQualityLevelsLoaded` fires.
   */
  getQualityLevels(): QualityLevel[] {
    if (!this.hls) return [];
    return this.hls.levels.map((level, index) => ({
      index,
      height: level.height ?? 0,
      bitrate: level.bitrate,
      name: level.height ? `${level.height}p` : `Level ${index + 1}`,
    }));
  }

  /**
   * Switches playback to the given quality level index.
   * Pass `-1` for automatic ABR selection.
   */
  setQualityLevel(index: number): void {
    if (this.hls) {
      this.hls.currentLevel = index;
    }
  }

  /**
   * Fully tears down the hls.js instance AND releases the MediaSource buffers
   * on the <video> element.
   *
   * **This method MUST be called unconditionally from ngOnDestroy().**
   * Skipping or conditionally calling it is a guaranteed memory leak:
   * hls.js maintains Web Workers and MediaSource buffers that are never GC'd
   * until explicitly released.
   */
  destroy(): void {
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }

    if (this.videoEl) {
      // Remove src so the browser releases the MediaSource/network connection.
      this.videoEl.removeAttribute('src');
      // video.load() is required to actually flush the media pipeline.
      this.videoEl.load();
      this.videoEl = null;
    }

    this.callbacks = null;
  }

  // ── Private ────────────────────────────────────────────────────────────────

  /**
   * Wires the hls.js event listeners required for quality level reporting
   * and the fatal-error recovery ladder.
   */
  private wireHlsEvents(): void {
    if (!this.hls) return;

    // ── Manifest parsed → expose quality levels ───────────────────────────
    this.hls.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
      if (!this.callbacks) return;
      const levels: QualityLevel[] = data.levels.map((level, index) => ({
        index,
        height: level.height ?? 0,
        bitrate: level.bitrate,
        name: level.height ? `${level.height}p` : `Level ${index + 1}`,
      }));
      this.callbacks.onQualityLevelsLoaded(levels);
    });

    // ── Error handler — implements the standard hls.js recovery ladder ────
    this.hls.on(Hls.Events.ERROR, (_evt, data) => {
      // Non-fatal errors are handled internally by hls.js; ignore them here.
      if (!data.fatal) return;

      switch (data.type) {
        case Hls.ErrorTypes.NETWORK_ERROR:
          // Re-start the network load — typically recovers transient failures.
          this.hls?.startLoad();
          break;

        case Hls.ErrorTypes.MEDIA_ERROR:
          // Attempt codec/decoder recovery.
          this.hls?.recoverMediaError();
          break;

        default:
          // Unrecoverable — destroy the hls.js instance and surface the error.
          this.destroy();
          this.callbacks?.onError(
            `Fatal HLS error – ${data.type}: ${data.details}`,
          );
          break;
      }
    });
  }
}
