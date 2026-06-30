/** Max long edge (px) for editor canvas preview — print resolution stays on export only. */
export const PREVIEW_MAX_EDGE_PX = 1200;

/** Scales poster dimensions down for on-screen preview (never above 1). */
export function computeDisplayScale(posterWidth: number, posterHeight: number): number {
  const maxEdge = Math.max(posterWidth, posterHeight);

  if (maxEdge <= 0) {
    return 1;
  }

  return Math.min(1, PREVIEW_MAX_EDGE_PX / maxEdge);
}

/** User zoom × display cap — CSS size and pointer hit-testing scale. */
export function computeEffectiveScale(zoom: number, displayScale: number): number {
  return zoom * displayScale;
}

export function computeEffectiveScaleForPoster(zoom: number, posterWidth: number, posterHeight: number): number {
  return computeEffectiveScale(zoom, computeDisplayScale(posterWidth, posterHeight));
}
