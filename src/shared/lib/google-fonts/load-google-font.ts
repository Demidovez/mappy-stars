import { buildGoogleFontPreviewStylesheetHref, buildGoogleFontRenderStylesheetHref } from "./build-css-url";
import { googleFontLinkId } from "./encode-family";
import { buildGoogleFontPreviewBatchStylesheetHref } from "./preview-batch-stylesheet-href";

export const MAX_FAMILIES_PER_PREVIEW_BATCH = 8;

const injectedLinkIds = new Set<string>();
const loadedPreviewBatchKeys = new Set<string>();

function sortFamiliesForBatch(families: readonly string[]): string[] {
  return [...new Set(families.map((family) => family.trim()).filter(Boolean))].sort((left, right) =>
    left.localeCompare(right),
  );
}

function dedupeFamiliesInOrder(families: readonly string[]): string[] {
  const seen = new Set<string>();
  const uniqueFamilies: string[] = [];

  for (const family of families) {
    const trimmed = family.trim();

    if (!trimmed || seen.has(trimmed)) {
      continue;
    }

    seen.add(trimmed);
    uniqueFamilies.push(trimmed);
  }

  return uniqueFamilies;
}

function chunkPreviewFamilies(families: readonly string[]): string[][] {
  const uniqueFamilies = dedupeFamiliesInOrder(families);
  const chunks: string[][] = [];

  for (let index = 0; index < uniqueFamilies.length; index += MAX_FAMILIES_PER_PREVIEW_BATCH) {
    chunks.push(uniqueFamilies.slice(index, index + MAX_FAMILIES_PER_PREVIEW_BATCH));
  }

  return chunks;
}

function hashPreviewBatchKey(families: readonly string[]): string {
  const key = sortFamiliesForBatch(families).join("\0");

  let hash = 2_166_136_261;

  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }

  return (hash >>> 0).toString(36);
}

export function ensureGoogleFontStylesheet(id: string, href: string): void {
  if (typeof document === "undefined") {
    return;
  }

  if (injectedLinkIds.has(id)) {
    return;
  }

  if (document.getElementById(id)) {
    injectedLinkIds.add(id);

    return;
  }

  const link = document.createElement("link");

  link.id = id;
  link.rel = "stylesheet";
  link.href = href;
  document.head.appendChild(link);
  injectedLinkIds.add(id);
}

export function loadGoogleFontPreview(family: string): void {
  const trimmed = family.trim();

  if (!trimmed) {
    return;
  }

  ensureGoogleFontStylesheet(googleFontLinkId(trimmed, "preview"), buildGoogleFontPreviewStylesheetHref(trimmed));
}

export function loadGoogleFontPreviewBatch(families: readonly string[]): void {
  if (families.length === 0 || typeof document === "undefined") {
    return;
  }

  for (const chunk of chunkPreviewFamilies(families)) {
    const batchKey = sortFamiliesForBatch(chunk).join("\0");

    if (loadedPreviewBatchKeys.has(batchKey)) {
      continue;
    }

    const id = `google-font-preview-batch-${hashPreviewBatchKey(chunk)}`;
    const href = buildGoogleFontPreviewBatchStylesheetHref(chunk);

    ensureGoogleFontStylesheet(id, href);
    loadedPreviewBatchKeys.add(batchKey);
  }
}

export function loadGoogleFontForRender(family: string, fontWeight?: number): void {
  const trimmed = family.trim();

  if (!trimmed) {
    return;
  }

  ensureGoogleFontStylesheet(
    googleFontLinkId(trimmed, "render", fontWeight),
    buildGoogleFontRenderStylesheetHref(trimmed, fontWeight),
  );
}

/** @internal Test helper */
export function resetGoogleFontStylesheetsForTests(): void {
  injectedLinkIds.clear();
  loadedPreviewBatchKeys.clear();
}
