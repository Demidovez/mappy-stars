/**
 * Keep POSTER_PX_PER_CM in sync with frontend/src/shared/lib/poster-print.ts
 * (300 px per inch → px per cm).
 */
export const POSTER_PX_PER_CM = 300 / 2.54;

/**
 * Fits ISO A0 @ 300 DPI (≈ 9932×14043 px) with headroom while bounding the
 * export rasterizer's memory. Keep in sync with the shared copy in
 * shared/lib/poster-print.ts.
 */
export const POSTER_MAX_EDGE_PX = 16_000;

export const POSTER_MIN_EDGE_PX = 1;

export function mmToPosterPxPair(widthMm: number, heightMm: number): { posterHeight: number; posterWidth: number } {
  return {
    posterWidth: Math.max(
      POSTER_MIN_EDGE_PX,
      Math.min(POSTER_MAX_EDGE_PX, Math.round((widthMm / 10) * POSTER_PX_PER_CM)),
    ),
    posterHeight: Math.max(
      POSTER_MIN_EDGE_PX,
      Math.min(POSTER_MAX_EDGE_PX, Math.round((heightMm / 10) * POSTER_PX_PER_CM)),
    ),
  };
}

/** Default canvas for new projects: ISO A3 portrait at 300 px/inch. */
export const DEFAULT_NEW_PROJECT_POSTER_PX = mmToPosterPxPair(297, 420);
