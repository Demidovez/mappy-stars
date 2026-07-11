#!/usr/bin/env node
/**
 * Normalizes a raw frame-shape SVG (typically exported from Illustrator/Inkscape) into the
 * form expected by `public/frame-shapes/` assets:
 *
 * - Root tag reduced to `<svg xmlns="..." viewBox="...">` (a missing viewBox is derived from
 *   the root width/height). Editor metadata, comments, and namespaced attributes are dropped.
 * - Every `style="..."` is converted to presentation attributes, because `tintShapeSvg`
 *   recolors only `fill=`/`stroke=` attributes (and correctly skips `fill="none"`).
 * - Content is wrapped in `<g fill="#000000">` so even paint-less artwork has a tintable
 *   attribute; elements with their own fill/stroke attributes keep them.
 *
 * Inner transforms are intentionally left as-is: the 9-slice renderer windows the artwork in
 * declared-viewBox coordinates, which already account for internal transforms.
 *
 * Usage: node scripts/normalize-frame-shape.mjs <input.svg> <output.svg>
 */

import fs from "node:fs";

const STYLE_PROP_TO_ATTR = new Set([
  "fill",
  "fill-opacity",
  "fill-rule",
  "opacity",
  "stroke",
  "stroke-dasharray",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-opacity",
  "stroke-width",
]);

function parseLength(raw) {
  const parsed = Number.parseFloat(String(raw).replace(/[a-z%]+$/i, ""));

  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function extractViewBox(rootAttrs) {
  const viewBoxMatch = rootAttrs.match(/\bviewBox\s*=\s*"([^"]+)"/i) ?? rootAttrs.match(/\bviewBox\s*=\s*'([^']+)'/i);

  if (viewBoxMatch?.[1]) {
    return viewBoxMatch[1].trim();
  }

  const widthMatch = rootAttrs.match(/\bwidth\s*=\s*["']([^"']+)["']/i);
  const heightMatch = rootAttrs.match(/\bheight\s*=\s*["']([^"']+)["']/i);
  const width = widthMatch ? parseLength(widthMatch[1]) : null;
  const height = heightMatch ? parseLength(heightMatch[1]) : null;

  if (width !== null && height !== null) {
    return `0 0 ${width} ${height}`;
  }

  throw new Error("SVG has neither a viewBox nor usable width/height on the root element");
}

function styleToAttributes(styleValue, existingAttrs) {
  const existing = new Set([...existingAttrs.matchAll(/([a-zA-Z-]+)\s*=/g)].map((m) => m[1].toLowerCase()));
  const attrs = [];

  for (const declaration of styleValue.split(";")) {
    const colon = declaration.indexOf(":");

    if (colon === -1) {
      continue;
    }

    const prop = declaration.slice(0, colon).trim().toLowerCase();
    const value = declaration.slice(colon + 1).trim();

    if (!STYLE_PROP_TO_ATTR.has(prop) || !value || existing.has(prop)) {
      continue;
    }

    attrs.push(`${prop}="${value}"`);
  }

  return attrs.join(" ");
}

export function normalizeFrameShapeSvg(rawSvg) {
  let svg = rawSvg
    .replace(/^﻿/, "")
    .replace(/<\?xml[\s\S]*?\?>/g, "")
    .replace(/<!DOCTYPE[\s\S]*?>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<metadata\b[\s\S]*?<\/metadata>/gi, "")
    .replace(/<sodipodi:namedview\b[^>]*?\/>/gi, "")
    .replace(/<sodipodi:namedview\b[\s\S]*?<\/sodipodi:namedview>/gi, "")
    .replace(/<(title|desc)\b[\s\S]*?<\/\1>/gi, "");

  const rootMatch = svg.match(/<svg\b([\s\S]*?)>/i);

  if (!rootMatch) {
    throw new Error("No <svg> root element found");
  }

  const viewBox = extractViewBox(rootMatch[1] ?? "");

  let inner = svg
    .slice(svg.indexOf(rootMatch[0]) + rootMatch[0].length)
    .replace(/<\/svg\s*>\s*$/i, "")
    // Editor-namespaced attributes whose xmlns declarations we drop from the root.
    .replace(/\s(?:inkscape|sodipodi|xml|dc|cc|rdf|xlink):[a-zA-Z-]+\s*=\s*"[^"]*"/g, "")
    .replace(/\s(?:inkscape|sodipodi|xml|dc|cc|rdf|xlink):[a-zA-Z-]+\s*=\s*'[^']*'/g, "");

  inner = inner.replace(/<([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g, (full, tag, attrs, selfClose) => {
    const styleMatch = attrs.match(/\sstyle\s*=\s*"([^"]*)"/i) ?? attrs.match(/\sstyle\s*=\s*'([^']*)'/i);

    if (!styleMatch) {
      return full;
    }

    const withoutStyle = attrs.replace(styleMatch[0], "");
    const converted = styleToAttributes(styleMatch[1] ?? "", withoutStyle);

    return `<${tag}${withoutStyle}${converted ? ` ${converted}` : ""}${selfClose}>`;
  });

  inner = inner.replace(/\n{3,}/g, "\n\n").trim();

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">\n<g fill="#000000">\n${inner}\n</g>\n</svg>\n`;
}

const [, , inputPath, outputPath] = process.argv;

if (inputPath && outputPath) {
  const normalized = normalizeFrameShapeSvg(fs.readFileSync(inputPath, "utf8"));

  fs.writeFileSync(outputPath, normalized);
  console.log(`normalized ${inputPath} -> ${outputPath} (${normalized.length} bytes)`);
} else if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop() ?? "")) {
  console.error("Usage: node scripts/normalize-frame-shape.mjs <input.svg> <output.svg>");
  process.exit(1);
}
