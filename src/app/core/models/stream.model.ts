export interface StreamSource {
  server: string;
  url: string;
}

export interface StreamResponse {
  tmdbId: string;
  category: 'movie' | 'tv';
  season?: number;
  episode?: number;
  streamUrl: string; // Default/Primary stream URL
  allSources: StreamSource[];
}
