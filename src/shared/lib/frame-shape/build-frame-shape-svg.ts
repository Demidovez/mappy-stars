import {
  parseRenderableViewBoxRect,
  parseShapeSvgViewBox,
  stripShapeSvgRoot,
  tintShapeSvg,
} from "../shape-assets/tint-shape-svg";

import type { FrameShapeSlice } from "./catalog";

export type BuildFrameShapeSvgParams = {
  color: string;
  /** Distance from the poster edge to the frame's placement box. */
  inset: number;
  opacityPercent: number;
  posterHeight: number;
  posterWidth: number;
  /** Raw content of the frame's normalized asset file. */
  rawSvg: string;
  /** 9-slice cut lines from the frame's catalog entry, in the asset's viewBox units. */
  slice: FrameShapeSlice;
};

/** Hard cap on tiles per edge so an extreme poster aspect ratio (e.g. a 16000×100px banner)
 *  can't blow up the export SVG / live preview into thousands of `<svg><use>` windows. */
const MAX_TILES_PER_EDGE = 512;

type ViewBox = { height: number; width: number; x: number; y: number };

const FALLBACK_VIEW_BOX: ViewBox = { x: 0, y: 0, width: 1, height: 1 };

function parseViewBoxRect(viewBox: string): ViewBox {
  const parts = viewBox
    .split(/[\s,]+/)
    .map((part) => Number.parseFloat(part))
    .filter((value) => Number.isFinite(value));

  return parseRenderableViewBoxRect(parts) ?? FALLBACK_VIEW_BOX;
}

/**
 * A nested <svg> viewport showing the source-viewBox window (wx, wy, ww, wh) scaled into the
 * poster-space rect (dx, dy, dw, dh). The default `overflow: hidden` crops the artwork to the
 * window; `preserveAspectRatio="none"` maps window to viewport exactly (corners stay uniform by
 * construction because their viewport is the window scaled by a single factor).
 */
function sliceWindow(
  srcId: string,
  wx: number,
  wy: number,
  ww: number,
  wh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): string {
  return (
    `<svg x="${dx}" y="${dy}" width="${dw}" height="${dh}" viewBox="${wx} ${wy} ${ww} ${wh}" ` +
    `preserveAspectRatio="none"><use href="#${srcId}" xlink:href="#${srcId}"/></svg>`
  );
}

/** djb2 over the artwork string — cheap and stable, only used to keep defs ids distinct. */
function hashString(value: string): string {
  let hash = 5381;

  for (let i = 0; i < value.length; i++) {
    hash = ((hash << 5) + hash + value.charCodeAt(i)) >>> 0;
  }

  return hash.toString(36);
}

/** Deterministic defs id, unique per artwork + tint, so several frame elements (same or
 *  different shapes/styles) can coexist in one export document without id collisions. */
function frameShapeSourceId(rawSvg: string, color: string): string {
  const colorKey = color.replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "none";

  return `frame-shape-src-${hashString(rawSvg)}-${colorKey}`;
}

/**
 * Places a frame-shape SVG onto the poster with true 9-slice scaling: the four corner windows
 * render at a uniform scale (derived from the poster's smaller dimension), the four edges tile
 * an integer number of ornament repeats between the corners, and the center stays empty. Tile
 * boundaries are computed from one shared formula, so adjacent tiles abut with no seams; the
 * only distortion is a bounded stretch along each edge's own axis (≤ ±25% at two tiles,
 * vanishing as tile count grows).
 */
export function buildFrameShapeSvg({
  color,
  inset,
  opacityPercent,
  posterHeight,
  posterWidth,
  rawSvg,
  slice,
}: BuildFrameShapeSvgParams): string {
  if (!(posterWidth > 0) || !(posterHeight > 0)) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" viewBox="0 0 0 0"></svg>`;
  }

  // Opacity is applied via the outer <g> below, not on the source: a single group-level opacity
  // composites the whole frame as one layer, so abutting tile edges never double-darken.
  const tinted = tintShapeSvg(rawSvg, color, 100);
  const { x: vx, y: vy, width: vw, height: vh } = parseViewBoxRect(parseShapeSvgViewBox(tinted));
  const { corner, edgeX, edgeY } = slice;
  const cx = Math.min(Math.max(1, corner.x), vw / 2);
  const cy = Math.min(Math.max(1, corner.y), vh / 2);
  const clampedInset = Math.min(Math.max(0, inset), Math.min(posterWidth, posterHeight) / 2);
  const rx = clampedInset;
  const ry = clampedInset;
  const rw = Math.max(1, posterWidth - 2 * clampedInset);
  const rh = Math.max(1, posterHeight - 2 * clampedInset);
  // Reference scale: at a poster whose smaller placement dimension equals the asset's smaller
  // viewBox dimension the frame renders at its designed size. Clamped so corners never overlap.
  const s = Math.min(Math.min(rw, rh) / Math.min(vw, vh), rw / (2 * cx), rh / (2 * cy));
  const cw = s * cx;
  const ch = s * cy;
  const srcId = frameShapeSourceId(rawSvg, color);

  const windows: string[] = [
    sliceWindow(srcId, vx, vy, cx, cy, rx, ry, cw, ch),
    sliceWindow(srcId, vx + vw - cx, vy, cx, cy, rx + rw - cw, ry, cw, ch),
    sliceWindow(srcId, vx, vy + vh - cy, cx, cy, rx, ry + rh - ch, cw, ch),
    sliceWindow(srcId, vx + vw - cx, vy + vh - cy, cx, cy, rx + rw - cw, ry + rh - ch, cw, ch),
  ];

  // Abutting viewports each anti-alias against the background, which reads as a hairline seam
  // at every joint (a conflation artifact, visible at any raster scale). Tiles therefore bleed
  // slightly past their cell on both ends, sampling the adjacent (identical, since the cut lines
  // run through straight/periodic art) source content, so joints — including the corner↔tile
  // ones — resolve over opaque ink instead of the background.
  const bleed = 0.005 * Math.min(rw, rh);
  // Horizontal edges: an integer count of tiles fills the span exactly (never a cut-off
  // fraction). Both boundaries of tile k come from the same formula, so neighbors meet bit-exact.
  const spanX = rw - 2 * cw;

  if (spanX > 0.5 && edgeX.length > 0) {
    const tiles = Math.min(MAX_TILES_PER_EDGE, Math.max(1, Math.round(spanX / (s * edgeX.length))));
    const bleedX = Math.min(bleed, spanX / tiles / 4);
    const srcBleedX = bleedX * ((edgeX.length * tiles) / spanX);

    for (let k = 0; k < tiles; k++) {
      const x0 = rx + cw + (k * spanX) / tiles - bleedX;
      const x1 = rx + cw + ((k + 1) * spanX) / tiles + bleedX;
      const wx = edgeX.start - srcBleedX;
      const ww = edgeX.length + 2 * srcBleedX;

      windows.push(sliceWindow(srcId, wx, vy, ww, cy, x0, ry, x1 - x0, ch));
      windows.push(sliceWindow(srcId, wx, vy + vh - cy, ww, cy, x0, ry + rh - ch, x1 - x0, ch));
    }
  }

  const spanY = rh - 2 * ch;

  if (spanY > 0.5 && edgeY.length > 0) {
    const tiles = Math.min(MAX_TILES_PER_EDGE, Math.max(1, Math.round(spanY / (s * edgeY.length))));
    const bleedY = Math.min(bleed, spanY / tiles / 4);
    const srcBleedY = bleedY * ((edgeY.length * tiles) / spanY);

    for (let k = 0; k < tiles; k++) {
      const y0 = ry + ch + (k * spanY) / tiles - bleedY;
      const y1 = ry + ch + ((k + 1) * spanY) / tiles + bleedY;
      const wy = edgeY.start - srcBleedY;
      const wh = edgeY.length + 2 * srcBleedY;

      windows.push(sliceWindow(srcId, vx, wy, cx, wh, rx, y0, cw, y1 - y0));
      windows.push(sliceWindow(srcId, vx + vw - cx, wy, cx, wh, rx + rw - cw, y0, cw, y1 - y0));
    }
  }

  const opacity = Math.min(1, Math.max(0, opacityPercent / 100));

  // A nested <svg> root (rather than a bare <g>) so this is both a valid standalone SVG document
  // and a valid child when embedded inside the poster's outer <svg>, matching every other element renderer.
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `width="${posterWidth}" height="${posterHeight}" viewBox="0 0 ${posterWidth} ${posterHeight}">` +
    `<defs><g id="${srcId}">${stripShapeSvgRoot(tinted)}</g></defs>` +
    `<g opacity="${opacity}">${windows.join("")}</g>` +
    `</svg>`
  );
}
