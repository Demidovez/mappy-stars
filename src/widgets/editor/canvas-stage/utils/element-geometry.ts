import { type CSSProperties } from "react";

import { type EditorElement } from "@/entities/project";

import { CANVAS_FRAME, OUTSIDE_POSTER_MASK_ALPHA } from "./constants";

export function posterPointInRotatedElementBounds(px: number, py: number, element: EditorElement): boolean {
  const cx = element.x + element.width / 2;
  const cy = element.y + element.height / 2;
  const dx = px - cx;
  const dy = py - cy;
  const rad = (-element.rotation * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const halfW = element.width / 2;
  const halfH = element.height / 2;

  return lx >= -halfW && lx <= halfW && ly >= -halfH && ly <= halfH;
}

/**
 * Fades element chrome + content to 50% opacity where it extends past the poster
 * (layout coordinates: poster is 0..posterW x 0..posterH in poster space; sizes use layoutZoom).
 */
export function posterOverflowMaskStyle(
  layoutZoom: number,
  posterWidth: number,
  posterHeight: number,
  elementX: number,
  elementY: number,
  elementWidth: number,
  elementHeight: number,
): CSSProperties {
  const el = elementX * layoutZoom;
  const et = elementY * layoutZoom;
  const ew = elementWidth * layoutZoom;
  const eh = elementHeight * layoutZoom;
  const W = posterWidth * layoutZoom;
  const H = posterHeight * layoutZoom;
  const x1 = Math.max(0, el);
  const y1 = Math.max(0, et);
  const x2 = Math.min(W, el + ew);
  const y2 = Math.min(H, et + eh);
  const iw = x2 - x1;
  const ih = y2 - y1;
  const clipLeft = x1 - el;
  const clipTop = y1 - et;

  const innerRect =
    iw > 0 && ih > 0
      ? `<rect x="${clipLeft}" y="${clipTop}" width="${iw}" height="${ih}" fill="white" fill-opacity="1"/>`
      : "";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ew}" height="${eh}"><rect width="100%" height="100%" fill="white" fill-opacity="${OUTSIDE_POSTER_MASK_ALPHA}"/>${innerRect}</svg>`;
  const href = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;

  return {
    WebkitMaskImage: href,
    maskImage: href,
    WebkitMaskSize: "100% 100%",
    maskSize: "100% 100%",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "0 0",
    maskPosition: "0 0",
  };
}

export function buildAlignmentTargets(
  elements: readonly EditorElement[],
  excludeIds: ReadonlySet<string>,
  posterWidth: number,
  posterHeight: number,
): { xs: number[]; ys: number[] } {
  const xs = new Set<number>([0, posterWidth / 2, posterWidth]);
  const ys = new Set<number>([0, posterHeight / 2, posterHeight]);

  for (const el of elements) {
    if (excludeIds.has(el.id) || el.visible === false) {
      continue;
    }

    if (el.type === CANVAS_FRAME) {
      continue;
    }

    xs.add(el.x);
    xs.add(el.x + el.width / 2);
    xs.add(el.x + el.width);
    ys.add(el.y);
    ys.add(el.y + el.height / 2);
    ys.add(el.y + el.height);
  }

  return { xs: [...xs], ys: [...ys] };
}

/**
 * Snap one axis (left / right / center vs targets). Returns poster-space position and guide coordinate.
 */
export function snapScalarAxis(
  rawStart: number,
  size: number,
  targets: readonly number[],
  threshold: number,
): { guide: null | number; value: number } {
  let bestDist = threshold;
  let result = rawStart;
  let guide: null | number = null;

  for (const t of targets) {
    const candidates: Array<{ dist: number; pos: number }> = [
      { pos: t, dist: Math.abs(rawStart - t) },
      { pos: t - size, dist: Math.abs(rawStart + size - t) },
      { pos: t - size / 2, dist: Math.abs(rawStart + size / 2 - t) },
    ];

    for (const c of candidates) {
      if (c.dist < bestDist) {
        bestDist = c.dist;
        result = c.pos;
        guide = t;
      }
    }
  }

  return { value: result, guide };
}

/** Axis-aligned bounds of an element in poster space (accounts for rotation). */
export function posterAabbForElement(element: EditorElement): {
  maxX: number;
  maxY: number;
  minX: number;
  minY: number;
} {
  const el = element;
  const rad = (el.rotation * Math.PI) / 180;
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const hw = el.width / 2;
  const hh = el.height / 2;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const corners = [
    { lx: -hw, ly: -hh },
    { lx: hw, ly: -hh },
    { lx: hw, ly: hh },
    { lx: -hw, ly: hh },
  ].map(({ lx, ly }) => ({
    x: cx + lx * cos - ly * sin,
    y: cy + lx * sin + ly * cos,
  }));

  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);

  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  };
}

function aabbsIntersect(
  a: { maxX: number; maxY: number; minX: number; minY: number },
  b: { maxX: number; maxY: number; minX: number; minY: number },
): boolean {
  return !(a.maxX < b.minX || a.minX > b.maxX || a.maxY < b.minY || a.minY > b.maxY);
}

export function collectElementsInMarquee(
  elements: readonly EditorElement[],
  marqueePoster: { maxX: number; maxY: number; minX: number; minY: number },
): string[] {
  const ids: string[] = [];

  for (const el of elements) {
    if (el.visible === false) {
      continue;
    }

    if (el.type === CANVAS_FRAME) {
      continue;
    }

    const box = posterAabbForElement(el);

    if (aabbsIntersect(box, marqueePoster)) {
      ids.push(el.id);
    }
  }

  return ids;
}

/** Poster-space bounds of the rendered map (the inscribed square in circle mode). */
export function starMapMapBounds(
  isCircle: boolean,
  origin: { x: number; y: number },
  w: number,
  h: number,
  minSide: number,
): { h: number; w: number; x: number; y: number } {
  if (isCircle) {
    return { x: origin.x + (w - minSide) / 2, y: origin.y + (h - minSide) / 2, w: minSide, h: minSide };
  }

  return { x: origin.x, y: origin.y, w, h };
}

export function starMapRingCenter(
  isCircle: boolean,
  w: number,
  h: number,
  minSide: number,
): { cx: number; cy: number } {
  return isCircle ? { cx: minSide / 2, cy: minSide / 2 } : { cx: w / 2, cy: h / 2 };
}
