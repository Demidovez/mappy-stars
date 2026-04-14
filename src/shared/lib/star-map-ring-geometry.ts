import type { StarMapRingFrame, StarMapRingLineStyle } from "../api/types";

/**
 * Padding so the axis-aligned selection box contains all ring geometry.
 * Per-axis expansion from element bounds (poster px).
 */
export function starMapRingSelectionPadPoster(
  elementWidth: number,
  elementHeight: number,
  frames: readonly StarMapRingFrame[],
): { padX: number; padY: number } {
  let padX = 0;
  let padY = 0;

  const w = elementWidth;
  const h = elementHeight;
  const R0 = Math.min(w, h) / 2;

  for (const f of frames) {
    const rOut = R0 - f.inset;
    padX = Math.max(padX, Math.max(0, rOut - w / 2));
    padY = Math.max(padY, Math.max(0, rOut - h / 2));
  }

  return { padX, padY };
}

/** Stroke radius (center of stroke) for SVG `circle`. */
export function starMapRingStrokeCenterRadius(
  elementWidth: number,
  elementHeight: number,
  inset: number,
  strokeWidth: number,
): number {
  const R0 = Math.min(elementWidth, elementHeight) / 2;
  return R0 - inset - strokeWidth / 2;
}

export function starMapRingLineDash(
  lineStyle: StarMapRingLineStyle,
  strokeWidth: number,
): { strokeDasharray?: string; strokeLinecap?: "round" | "butt" } {
  const sw = Math.max(0.5, strokeWidth);

  switch (lineStyle) {
    case "dashed":
      return { strokeDasharray: `${3 * sw} ${2 * sw}`, strokeLinecap: "butt" };
    case "dotted":
      return { strokeDasharray: `0 ${2 * sw}`, strokeLinecap: "round" };
    default:
      return {};
  }
}

/**
 * Draw outer rings first (larger radius) so inner rings stay visible.
 */
export function sortStarMapRingsForDraw(
  elementWidth: number,
  elementHeight: number,
  frames: readonly StarMapRingFrame[],
): StarMapRingFrame[] {
  const w = elementWidth;
  const h = elementHeight;

  return [...frames].sort((a, b) => {
    const ra = starMapRingStrokeCenterRadius(w, h, a.inset, a.strokeWidth);
    const rb = starMapRingStrokeCenterRadius(w, h, b.inset, b.strokeWidth);
    return rb - ra;
  });
}
