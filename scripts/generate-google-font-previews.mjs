import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import opentype from "opentype.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const FAMILIES_JSON_PATH = path.join(ROOT_DIR, "src/shared/data/google-font-families.json");
const OUTPUT_DIR = path.join(ROOT_DIR, "public/google-font-previews");
const GOOGLE_FONTS_CSS_ORIGIN = "https://fonts.googleapis.com/css2";
const GSTATIC_FONT_URL_PATTERN = /url\((https:\/\/fonts\.gstatic\.com[^)]+)\)/;
const USER_AGENT = "Mozilla/5.0 (Windows NT 6.1; WOW64; rv:35.0) Gecko/20100101 Firefox/35.0";
const PREVIEW_FONT_SIZE_PX = 16;
const PREVIEW_FILL = "currentColor";
const DEFAULT_CONCURRENCY = 8;

/** Fonts whose default CSS2 request needs an explicit axis (no regular 400). */
const PREVIEW_FAMILY_PARAMS = {
  Buda: "Buda:wght@300",
  Molle: "Molle:ital@1",
  Sunflower: "Sunflower:wght@500",
  UnifrakturCook: "UnifrakturCook:wght@700",
};

function parseArgs(argv) {
  const options = {
    concurrency: DEFAULT_CONCURRENCY,
    force: false,
    limit: null,
    manifestOnly: false,
    missingOnly: false,
  };

  for (const arg of argv) {
    if (arg === "--force") {
      options.force = true;
      continue;
    }

    if (arg === "--manifest-only") {
      options.manifestOnly = true;
      continue;
    }

    if (arg === "--missing-only") {
      options.missingOnly = true;
      continue;
    }

    if (arg.startsWith("--limit=")) {
      options.limit = Number(arg.slice("--limit=".length));
      continue;
    }

    if (arg.startsWith("--concurrency=")) {
      options.concurrency = Number(arg.slice("--concurrency=".length));
    }
  }

  return options;
}

function googleFontFamilySlug(family) {
  const slug = family
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || "unknown";
}

function encodeGoogleFontFamilyParam(family) {
  return family.trim().replace(/\s+/g, "+");
}

function getGoogleFontPreviewFamilyParam(family) {
  return PREVIEW_FAMILY_PARAMS[family.trim()] ?? encodeGoogleFontFamilyParam(family);
}

function buildPreviewCssQuery(family) {
  const familyParam = getGoogleFontPreviewFamilyParam(family);
  const textParam = encodeURIComponent(family.trim());

  return `family=${familyParam}&text=${textParam}&display=swap`;
}

function extractFontFileUrl(css) {
  const match = css.match(GSTATIC_FONT_URL_PATTERN);

  return match?.[1]?.replace(/['"]/g, "") ?? null;
}

async function fetchPreviewStylesheet(family) {
  const query = buildPreviewCssQuery(family);
  const response = await fetch(`${GOOGLE_FONTS_CSS_ORIGIN}?${query}`, {
    headers: { "User-Agent": USER_AGENT },
  });

  if (!response.ok) {
    return null;
  }

  const css = await response.text();

  if (!css.includes("@font-face")) {
    return null;
  }

  return css;
}

async function downloadFontBuffer(fontUrl) {
  const response = await fetch(fontUrl, {
    headers: { "User-Agent": USER_AGENT },
  });

  if (!response.ok) {
    return null;
  }

  return Buffer.from(await response.arrayBuffer());
}

function familyNameHasRenderableGlyphs(font, family) {
  for (const char of family.trim()) {
    if (font.charToGlyph(char).index === 0) {
      return false;
    }
  }

  return true;
}

function isUsablePreviewPathData(pathData) {
  if (!pathData.trim()) {
    return false;
  }

  if (pathData.length > 20_000) {
    return false;
  }

  const tofuBoxes = pathData.match(/M(\d+) 16L\1 16/g) ?? [];

  return tofuBoxes.length < 3;
}

function isUsablePreviewSvgMarkup(svg) {
  const pathMatch = svg.match(/d="([^"]*)"/);

  if (!pathMatch) {
    return false;
  }

  const viewBoxMatch = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);

  if (viewBoxMatch && Number(viewBoxMatch[1]) <= 8 && Number(viewBoxMatch[2]) <= 8) {
    return false;
  }

  return isUsablePreviewPathData(pathMatch[1] ?? "");
}

async function writePreviewManifest() {
  const slugs = [];

  for (const file of await fs.readdir(OUTPUT_DIR)) {
    if (!file.endsWith(".svg")) {
      continue;
    }

    const svg = await fs.readFile(path.join(OUTPUT_DIR, file), "utf8");

    if (!isUsablePreviewSvgMarkup(svg)) {
      continue;
    }

    slugs.push(file.slice(0, -".svg".length));
  }

  slugs.sort((left, right) => left.localeCompare(right));

  await fs.writeFile(path.join(OUTPUT_DIR, "manifest.json"), `${JSON.stringify(slugs)}\n`, "utf8");

  console.log(`Wrote manifest with ${slugs.length} preview SVGs.`);
}

function buildOutlinedPreviewSvg(path) {
  const pathData = path.toPathData(2);

  if (!isUsablePreviewPathData(pathData)) {
    throw new Error("preview path is not renderable");
  }

  const bbox = path.getBoundingBox();
  const padding = 2;
  const width = Math.ceil(bbox.x2 - bbox.x1) + padding * 2;
  const height = Math.ceil(bbox.y2 - bbox.y1) + padding * 2;
  const offsetX = -bbox.x1 + padding;
  const offsetY = -bbox.y1 + padding;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-hidden="true">
  <path d="${pathData}" fill="${PREVIEW_FILL}" transform="translate(${offsetX} ${offsetY})"/>
</svg>
`;
}

async function generatePreviewSvg(family) {
  const css = await fetchPreviewStylesheet(family);

  if (!css) {
    throw new Error("stylesheet unavailable");
  }

  const fontUrl = extractFontFileUrl(css);

  if (!fontUrl) {
    throw new Error("font file url missing");
  }

  const fontBuffer = await downloadFontBuffer(fontUrl);

  if (!fontBuffer) {
    throw new Error("font file download failed");
  }

  const font = opentype.parse(
    fontBuffer.buffer.slice(fontBuffer.byteOffset, fontBuffer.byteOffset + fontBuffer.byteLength),
  );

  if (!familyNameHasRenderableGlyphs(font, family)) {
    throw new Error("font has no glyphs for family name");
  }

  const glyphPath = font.getPath(family.trim(), 0, PREVIEW_FONT_SIZE_PX, PREVIEW_FONT_SIZE_PX);

  return buildOutlinedPreviewSvg(glyphPath);
}

async function mapWithConcurrency(items, concurrency, mapper) {
  const results = [];
  let index = 0;

  async function worker() {
    while (index < items.length) {
      const currentIndex = index;
      index += 1;
      results[currentIndex] = await mapper(items[currentIndex], currentIndex);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));

  return results;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  if (options.manifestOnly) {
    await writePreviewManifest();

    return;
  }

  const familiesJson = JSON.parse(await fs.readFile(FAMILIES_JSON_PATH, "utf8"));
  let families = familiesJson.fonts;

  if (options.limit !== null && Number.isFinite(options.limit)) {
    families = families.slice(0, options.limit);
  }

  const targets = [];

  for (const family of families) {
    const outputPath = path.join(OUTPUT_DIR, `${googleFontFamilySlug(family)}.svg`);

    if (options.missingOnly && !options.force) {
      try {
        await fs.access(outputPath);
        continue;
      } catch {
        // generate missing file
      }
    }

    if (!options.force && !options.missingOnly) {
      try {
        await fs.access(outputPath);
        continue;
      } catch {
        // generate new file
      }
    }

    targets.push({ family, outputPath });
  }

  console.log(`Generating ${targets.length} font preview SVGs...`);

  let succeeded = 0;
  let failed = 0;

  await mapWithConcurrency(targets, options.concurrency, async ({ family, outputPath }) => {
    try {
      const svg = await generatePreviewSvg(family);
      await fs.writeFile(outputPath, svg, "utf8");
      succeeded += 1;
      console.log(`✓ ${family}`);
    } catch (error) {
      failed += 1;
      const message = error instanceof Error ? error.message : "unknown error";
      console.warn(`✗ ${family}: ${message}`);
    }
  });

  console.log(`Done. ${succeeded} succeeded, ${failed} failed.`);

  await writePreviewManifest();
}

await main();
