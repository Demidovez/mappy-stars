#!/usr/bin/env node
/**
 * Trims the outer whitespace margin baked into a normalized frame-shape SVG by shrinking its
 * viewBox to the artwork's tight ink bounding box (plus a hairline pad for anti-aliasing).
 *
 * Frame artwork is often drawn with a safety margin between the original artboard edge and the
 * first visible stroke. The 9-slice renderer (`build-frame-shape-svg.ts`) anchors its corner
 * windows to the viewBox edge, so that margin survives as a visible gap between the poster edge
 * and the frame at `inset = 0`. Cropping the viewBox to the ink bounds removes it without moving
 * any path data.
 *
 * After cropping, re-run `measure-frame-slice.mjs` — the corner/edge cut lines are offsets from
 * the viewBox edge and must be recomputed against the new bounds.
 *
 * Usage: node scripts/crop-frame-shape-margin.mjs <normalized.svg> [...more.svg]
 */

import fs from "node:fs";
import path from "node:path";

import { parseViewBox, rasterizeInkMask } from "./frame-shape-svg-utils.mjs";

const RENDER_WIDTH = 2400;
/** Pad past the detected ink bounds, as a fraction of min(vw, vh) — absorbs AA falloff. */
const PAD_FRACTION = 0.002;

function inkBounds(svg, viewBox) {
  const { ink, width, height } = rasterizeInkMask(svg, RENDER_WIDTH);
  const scale = width / viewBox.width;

  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (ink[y * width + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    throw new Error("No ink found — is the SVG blank?");
  }

  return {
    minX: viewBox.x + minX / scale,
    maxX: viewBox.x + (maxX + 1) / scale,
    minY: viewBox.y + minY / scale,
    maxY: viewBox.y + (maxY + 1) / scale,
  };
}

export function cropFrameShapeMargin(rawSvg) {
  const viewBox = parseViewBox(rawSvg);
  const bounds = inkBounds(rawSvg, viewBox);
  const pad = Math.min(viewBox.width, viewBox.height) * PAD_FRACTION;

  const minX = Math.max(viewBox.x, bounds.minX - pad);
  const minY = Math.max(viewBox.y, bounds.minY - pad);
  const maxX = Math.min(viewBox.x + viewBox.width, bounds.maxX + pad);
  const maxY = Math.min(viewBox.y + viewBox.height, bounds.maxY + pad);
  const newViewBox = `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;

  const cropped = rawSvg.replace(/viewBox\s*=\s*"[^"]+"/i, `viewBox="${newViewBox}"`);

  return {
    svg: cropped,
    before: viewBox,
    after: { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
  };
}

const inputs = process.argv.slice(2);

if (inputs.length === 0) {
  console.error("Usage: node scripts/crop-frame-shape-margin.mjs <normalized.svg> [...more.svg]");
  process.exit(1);
}

for (const input of inputs) {
  const raw = fs.readFileSync(input, "utf8");
  const { svg, before, after } = cropFrameShapeMargin(raw);
  const marginLeft = after.x - before.x;
  const marginTop = after.y - before.y;
  const marginRight = before.x + before.width - (after.x + after.width);
  const marginBottom = before.y + before.height - (after.y + after.height);

  fs.writeFileSync(input, svg);
  console.log(
    `${path.basename(input)}: viewBox ${before.x} ${before.y} ${before.width} ${before.height} -> ` +
      `${after.x.toFixed(2)} ${after.y.toFixed(2)} ${after.width.toFixed(2)} ${after.height.toFixed(2)} ` +
      `(trimmed L${marginLeft.toFixed(2)} T${marginTop.toFixed(2)} R${marginRight.toFixed(2)} B${marginBottom.toFixed(2)})`,
  );

  const trimFraction = 1 - (after.width * after.height) / (before.width * before.height);

  if (trimFraction < 0.001) {
    console.warn(
      `  ⚠ trimmed <0.1% — this asset's "ink" (alpha > 127) likely touches the viewBox edge ` +
        `already (e.g. a full-bleed background rect or watermark). Crop was a no-op; check the ` +
        `file visually instead of assuming inset=0 will be flush.`,
    );
  }
}
