#!/usr/bin/env node
/**
 * Suggests `FrameShapeSlice` catalog values for a normalized frame-shape SVG by rasterizing it
 * and finding where each corner motif ends and the (straight or periodic) edge art begins.
 *
 * Method: render via resvg, then compare ink signatures column-by-column (for corner.x) and
 * row-by-row (for corner.y) against the mid-edge steady state; the corner extent is the last
 * position that still differs. Asymmetric artwork (e.g. an ornament in only one corner) is
 * handled by taking the max extent across both ends of both bands. The edge window is a span
 * centered between the corners.
 *
 * The numbers are a starting point — verify visually and nudge cut lines into whitespace gaps.
 *
 * Usage: node scripts/measure-frame-slice.mjs <normalized.svg> [...more.svg]
 */

import fs from "node:fs";
import path from "node:path";

import { parseViewBox, rasterizeInkMask } from "./frame-shape-svg-utils.mjs";

const RENDER_WIDTH = 1200;
/** Ink-signature mismatch tolerance, px per column/row. Absorbs anti-aliasing noise. */
const MISMATCH_TOLERANCE = 2;
/** Padding added past the detected corner extent, as a fraction of min(vw, vh). */
const PAD_FRACTION = 0.015;

function rasterize(svg) {
  return rasterizeInkMask(svg, RENDER_WIDTH);
}

/** Rows with ink at column x, restricted to [rowFrom, rowTo). */
function columnSignature(img, x, rowFrom, rowTo) {
  const rows = [];

  for (let y = rowFrom; y < rowTo; y++) {
    if (img.ink[y * img.width + x]) {
      rows.push(y);
    }
  }

  return rows;
}

function rowSignature(img, y, colFrom, colTo) {
  const cols = [];

  for (let x = colFrom; x < colTo; x++) {
    if (img.ink[y * img.width + x]) {
      cols.push(x);
    }
  }

  return cols;
}

function signatureMismatch(a, b) {
  const setB = new Set(b);
  let mismatch = 0;

  for (const v of a) {
    if (!setB.has(v) && !setB.has(v - 1) && !setB.has(v + 1)) {
      mismatch++;
    }
  }

  const setA = new Set(a);

  for (const v of b) {
    if (!setA.has(v) && !setA.has(v - 1) && !setA.has(v + 1)) {
      mismatch++;
    }
  }

  return mismatch;
}

/**
 * Largest offset from either end of the scan axis at which the band's ink signature still
 * differs from the steady state sampled at the scan-axis midpoint.
 */
function cornerExtent(img, { axis, bandFrom, bandTo }) {
  const scanLength = axis === "x" ? img.width : img.height;
  const mid = Math.floor(scanLength / 2);
  const signatureAt = (pos) =>
    axis === "x" ? columnSignature(img, pos, bandFrom, bandTo) : rowSignature(img, pos, bandFrom, bandTo);
  const steady = signatureAt(mid);
  const limit = Math.floor(scanLength * 0.45);
  let extent = 0;

  for (let offset = limit; offset >= 0; offset--) {
    const fromStart = signatureAt(offset);
    const fromEnd = signatureAt(scanLength - 1 - offset);

    if (
      signatureMismatch(fromStart, steady) > MISMATCH_TOLERANCE ||
      signatureMismatch(fromEnd, steady) > MISMATCH_TOLERANCE
    ) {
      extent = offset + 1;
      break;
    }
  }

  return extent;
}

/** Ink extent of the edge band nearest each side, measured at the perpendicular midline. */
function bandExtents(img) {
  const midX = Math.floor(img.width / 2);
  const midY = Math.floor(img.height / 2);
  const colRows = columnSignature(img, midX, 0, img.height);
  const rowCols = rowSignature(img, midY, 0, img.width);
  const topBand = colRows.filter((y) => y < img.height / 2);
  const bottomBand = colRows.filter((y) => y >= img.height / 2);
  const leftBand = rowCols.filter((x) => x < img.width / 2);
  const rightBand = rowCols.filter((x) => x >= img.width / 2);

  return {
    top: topBand.length ? Math.max(...topBand) + 1 : Math.floor(img.height * 0.1),
    bottom: bottomBand.length ? Math.min(...bottomBand) : Math.ceil(img.height * 0.9),
    left: leftBand.length ? Math.max(...leftBand) + 1 : Math.floor(img.width * 0.1),
    right: rightBand.length ? Math.min(...rightBand) : Math.ceil(img.width * 0.9),
  };
}

export function measureFrameSlice(svg) {
  const viewBox = parseViewBox(svg);
  const img = rasterize(svg);
  const scale = img.width / viewBox.width;
  const bands = bandExtents(img);

  // corner.x: scan the horizontal bands (top and bottom) along x, both directions.
  const cornerXPx = Math.max(
    cornerExtent(img, { axis: "x", bandFrom: 0, bandTo: bands.top }),
    cornerExtent(img, { axis: "x", bandFrom: bands.bottom, bandTo: img.height }),
  );
  // corner.y: scan the vertical bands (left and right) along y, both directions.
  const cornerYPx = Math.max(
    cornerExtent(img, { axis: "y", bandFrom: 0, bandTo: bands.left }),
    cornerExtent(img, { axis: "y", bandFrom: bands.right, bandTo: img.width }),
  );

  const pad = Math.min(viewBox.width, viewBox.height) * PAD_FRACTION;
  const cornerX = Math.min(Math.ceil(cornerXPx / scale + pad), viewBox.width / 2 - 1);
  const cornerY = Math.min(Math.ceil(cornerYPx / scale + pad), viewBox.height / 2 - 1);

  const spanX = viewBox.width - 2 * cornerX;
  const spanY = viewBox.height - 2 * cornerY;
  const edgeXLength = Math.round(Math.min(spanX * 0.8, Math.min(viewBox.width, viewBox.height) * 0.25));
  const edgeYLength = Math.round(Math.min(spanY * 0.8, Math.min(viewBox.width, viewBox.height) * 0.25));

  return {
    corner: { x: cornerX, y: cornerY },
    edgeX: { start: Math.round(viewBox.x + cornerX + (spanX - edgeXLength) / 2), length: edgeXLength },
    edgeY: { start: Math.round(viewBox.y + cornerY + (spanY - edgeYLength) / 2), length: edgeYLength },
  };
}

const inputs = process.argv.slice(2);

if (inputs.length === 0) {
  console.error("Usage: node scripts/measure-frame-slice.mjs <normalized.svg> [...more.svg]");
  process.exit(1);
}

for (const input of inputs) {
  const slice = measureFrameSlice(fs.readFileSync(input, "utf8"));

  console.log(`${path.basename(input)}: ${JSON.stringify(slice)}`);
}
