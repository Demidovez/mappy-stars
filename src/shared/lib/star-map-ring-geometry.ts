import type { StarMapRingFrame, StarMapRingLineStyle } from "../api/types";

/** Distance from center to the outer edge of the stroke (stroke is centered on the path). */
export function starMapRingOuterEdgeRadius(
  elementWidth: number,
  elementHeight: number,
  inset: number,
): number {
  const R0 = Math.min(elementWidth, elementHeight) / 2;
  return R0 - inset;
}

/** Extra slack so SVG / round caps / AA do not clip (scales with stroke width). */
function starMapRingRenderBleedPx(strokeWidth: number): number {
  const sw = Number.isFinite(strokeWidth) ? strokeWidth : 0;
  return Math.min(12, Math.max(0.75, sw * 0.45));
}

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

  for (const f of frames) {
    const rOut =
      starMapRingOuterEdgeRadius(w, h, f.inset) +
      starMapRingRenderBleedPx(f.strokeWidth);
    padX = Math.max(padX, Math.max(0, rOut - w / 2));
    padY = Math.max(padY, Math.max(0, rOut - h / 2));
  }

  return { padX, padY };
}

/**
 * viewBox that includes all stroke geometry (may use negative origin).
 * `layout === "circle"`: ring coordinates live in the inscribed square 0…minSide.
 * `layout === "rect"`: coordinates in 0…w × 0…h.
 */
export function starMapRingSvgViewBoxString(
  layout: "circle" | "rect",
  elementWidth: number,
  elementHeight: number,
  minSide: number,
  frames: readonly StarMapRingFrame[],
): string {
  const w = elementWidth;
  const h = elementHeight;

  if (frames.length === 0) {
    return layout === "circle" ? `0 0 ${minSide} ${minSide}` : `0 0 ${w} ${h}`;
  }

  const cx = layout === "circle" ? minSide / 2 : w / 2;
  const cy = layout === "circle" ? minSide / 2 : h / 2;

  let maxExtent = 0;
  for (const f of frames) {
    const outer = starMapRingOuterEdgeRadius(w, h, f.inset);
    const bleed = starMapRingRenderBleedPx(f.strokeWidth);
    maxExtent = Math.max(maxExtent, outer + bleed);
  }

  if (layout === "circle") {
    const left = Math.min(0, cx - maxExtent);
    const top = Math.min(0, cy - maxExtent);
    const right = Math.max(minSide, cx + maxExtent);
    const bottom = Math.max(minSide, cy + maxExtent);
    return `${left} ${top} ${right - left} ${bottom - top}`;
  }

  const left = Math.min(0, cx - maxExtent);
  const top = Math.min(0, cy - maxExtent);
  const right = Math.max(w, cx + maxExtent);
  const bottom = Math.max(h, cy + maxExtent);
  return `${left} ${top} ${right - left} ${bottom - top}`;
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
