/**
 * A subtitle/caption track to be attached to the player via <track> elements.
 */
export interface SubtitleTrack {
  label: string;
  lang: string;
  url: string;
}

/**
 * A single HLS quality level exposed to the UI for manual quality selection.
 */
export interface QualityLevel {
  /** hls.js level index — pass back to HlsEngineService.setQualityLevel(). */
  index: number;
  /** Vertical resolution (e.g. 1080, 720, 480). 0 when unknown. */
  height: number;
  /** Bitrate in bits-per-second. */
  bitrate: number;
  /** Human-readable label, e.g. "1080p" or "Auto". */
  name: string;
}

/**
 * Callbacks that HlsEngineService fires back into the component layer.
 * Keeping these as typed callbacks (instead of Observables) avoids forcing
 * RxJS into the engine service while still providing a clear contract.
 */
export interface HlsEventCallbacks {
  /** Called on a fatal, unrecoverable HLS error after all recovery attempts. */
  onError: (message: string) => void;
  /** Called once the HLS manifest is parsed and quality levels are known. */
  onQualityLevelsLoaded: (levels: QualityLevel[]) => void;
}
