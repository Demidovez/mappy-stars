#!/usr/bin/env node
/**
 * Strips dead editor metadata from a normalized frame-shape SVG: `id="..."` attributes left over
 * from Illustrator/Inkscape (`path4268`, `layer1`, `rect4729`, ...) that nothing in the file or
 * the 9-slice renderer references (`build-frame-shape-svg.ts` mints its own ids for the source
 * `<defs>` at render time), plus the ragged multi-line attribute formatting some exports carry.
 * Geometry, transforms, and presentation attributes are left untouched.
 *
 * Ids referenced elsewhere in the file via `url(#id)` or `href="#id"` — e.g. a `<clipPath>` or
 * `<linearGradient>` in a raw Illustrator export — are kept, since stripping them would leave the
 * reference dangling and silently drop the clip/fill.
 *
 * Usage: node scripts/strip-frame-shape-cruft.mjs <normalized.svg> [...more.svg]
 */

import fs from "node:fs";
import path from "node:path";

export function stripFrameShapeCruft(rawSvg) {
  const referencedIds = new Set();

  for (const match of rawSvg.matchAll(/(?:url\(#|(?:xlink:)?href="#)([^)"]+)/g)) {
    referencedIds.add(match[1]);
  }

  return rawSvg
    .replace(/\s+id="([^"]*)"/g, (attr, id) => (referencedIds.has(id) ? attr : ""))
    .replace(/[ \t]*\n[ \t]*/g, " ")
    .replace(/<(g|rect|path|circle|ellipse|line|polyline|polygon)\s+/g, "<$1 ")
    .replace(/  +/g, " ")
    .replace(/ \/>/g, "/>")
    .replace(/> </g, ">\n<");
}

const inputs = process.argv.slice(2);

if (inputs.length === 0) {
  console.error("Usage: node scripts/strip-frame-shape-cruft.mjs <normalized.svg> [...more.svg]");
  process.exit(1);
}

for (const input of inputs) {
  const before = fs.readFileSync(input, "utf8");
  const after = stripFrameShapeCruft(before);

  fs.writeFileSync(input, after);
  console.log(`${path.basename(input)}: ${before.length} -> ${after.length} bytes`);
}
