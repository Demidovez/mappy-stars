#!/usr/bin/env node
/**
 * Shared helpers for the frame-shape asset pipeline (normalize → crop → measure → strip). Kept
 * here instead of duplicated per-script so the viewBox-parsing and ink-detection rules used across
 * the pipeline can only drift by changing one file.
 */

import { Resvg } from "@resvg/resvg-js";

/** Alpha above which a rendered pixel counts as "ink" (vs. background/anti-aliasing falloff). */
export const INK_ALPHA_THRESHOLD = 127;

export function parseViewBox(svg) {
  const match = svg.match(/viewBox\s*=\s*"([^"]+)"/i);
  const parts = (match?.[1] ?? "").split(/[\s,]+/).map(Number);

  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    throw new Error("SVG has no parsable viewBox");
  }

  return { x: parts[0], y: parts[1], width: parts[2], height: parts[3] };
}

/** Rasterizes to a 1-bit ink mask (alpha > {@link INK_ALPHA_THRESHOLD}) at the given render width. */
export function rasterizeInkMask(svg, renderWidth) {
  const rendered = new Resvg(svg, { fitTo: { mode: "width", value: renderWidth } }).render();
  const { width, height } = rendered;
  const rgba = rendered.pixels;
  const ink = new Uint8Array(width * height);

  for (let i = 0; i < width * height; i++) {
    ink[i] = rgba[i * 4 + 3] > INK_ALPHA_THRESHOLD ? 1 : 0;
  }

  return { ink, width, height };
}
