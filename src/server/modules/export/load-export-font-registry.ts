import opentype from "opentype.js";

import { buildGoogleFontRenderCssQuery } from "@/shared/lib/google-fonts/build-css-url";
import { extractGoogleFontFileUrl, fetchGoogleFontStylesheetCss } from "@/shared/lib/google-fonts/fetch-stylesheet";
import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { collectGoogleFontRenderRequests } from "@/shared/lib/google-fonts/project-google-font-requests";

import { type ExportFontRegistry, exportFontRegistryKey } from "./export-font-registry";

import type { ProjectRow } from "./types";

/** Same UA as preview generation — Google returns WOFF that opentype.js can parse. */
const EXPORT_FONT_USER_AGENT = "Mozilla/5.0 (Windows NT 6.1; WOW64; rv:35.0) Gecko/20100101 Firefox/35.0";

async function downloadExportFontBuffer(fontUrl: string): Promise<Buffer | null> {
  const response = await fetch(fontUrl, {
    headers: { "User-Agent": EXPORT_FONT_USER_AGENT },
  });

  if (!response.ok) {
    return null;
  }

  const buffer = Buffer.from(await response.arrayBuffer());

  return buffer.byteLength > 0 ? buffer : null;
}

function parseExportFontBuffer(buffer: Buffer): null | opentype.Font {
  try {
    const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);

    return opentype.parse(arrayBuffer as ArrayBuffer);
  } catch {
    return null;
  }
}

export async function loadExportFontRegistry(project: ProjectRow): Promise<ExportFontRegistry> {
  const registry: ExportFontRegistry = new Map();
  const requests = collectGoogleFontRenderRequests(project);

  for (const { family, fontWeight } of requests) {
    const snappedWeight = snapGoogleFontWeight(family, fontWeight);
    const registryKey = exportFontRegistryKey(family, snappedWeight);

    if (registry.has(registryKey)) {
      continue;
    }

    const css = await fetchGoogleFontStylesheetCss(
      buildGoogleFontRenderCssQuery(family, snappedWeight),
      EXPORT_FONT_USER_AGENT,
    );

    if (!css) {
      continue;
    }

    const fontUrl = extractGoogleFontFileUrl(css);

    if (!fontUrl) {
      continue;
    }

    const buffer = await downloadExportFontBuffer(fontUrl);

    if (!buffer) {
      continue;
    }

    const font = parseExportFontBuffer(buffer);

    if (!font) {
      continue;
    }

    registry.set(registryKey, font);
  }

  return registry;
}
