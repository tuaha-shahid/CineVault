import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    // Client-side rendering for all routes.
    // This keeps the SSR server scaffold intact for future server-rendered
    // routes while avoiding NG0401 (missing bootstrap context) that occurs
    // when Angular tries to statically extract routes from a component that
    // relies on browser-only APIs (hls.js / MediaSource).
    path: '**',
    renderMode: RenderMode.Client,
  },
];

