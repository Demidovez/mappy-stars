import { buildGoogleFontDocumentSpec } from "./css-font-family";
import { googleFontLinkId } from "./encode-family";
import { waitForGoogleFontStylesheet } from "./google-font-stylesheet";
import { loadGoogleFontForRender } from "./load-google-font";

export const GOOGLE_FONT_RENDER_SIZE_PX = 16;

const RENDER_LOAD_TIMEOUT_MS = 10_000;
const RENDER_CHECK_INTERVAL_MS = 16;

export type GoogleFontRenderTarget = {
  fontFamily: string;
  fontWeight: number;
};

export type StableGoogleFontRender = GoogleFontRenderTarget & {
  /** Hide canvas text until the first render font has settled (avoids initial fallback flash). */
  hideUntilFirstSettle: boolean;
  /** True while the requested family/weight is not yet safe to paint. */
  isSettling: boolean;
};

function waitForGoogleFontPaintReady(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

export function readSyncGoogleFontRenderTarget(family: string, fontWeight: number): GoogleFontRenderTarget | null {
  const trimmed = family.trim();

  if (!trimmed) {
    return null;
  }

  const fontSpec = buildGoogleFontDocumentSpec(trimmed, GOOGLE_FONT_RENDER_SIZE_PX, fontWeight);

  if (fontSpec === null || typeof document === "undefined" || !document.fonts.check(fontSpec)) {
    return null;
  }

  return { fontFamily: trimmed, fontWeight };
}

async function waitForGoogleFontDocumentCheck(fontSpec: string, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    if (document.fonts.check(fontSpec)) {
      return;
    }

    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, RENDER_CHECK_INTERVAL_MS);
    });
  }
}

export async function ensureGoogleFontRenderReady(family: string, fontWeight: number): Promise<void> {
  const trimmed = family.trim();

  if (!trimmed) {
    return;
  }

  loadGoogleFontForRender(trimmed, fontWeight);

  const fontSpec = buildGoogleFontDocumentSpec(trimmed, GOOGLE_FONT_RENDER_SIZE_PX, fontWeight);

  if (!fontSpec) {
    return;
  }

  const renderStylesheetLinkId = googleFontLinkId(trimmed, "render", fontWeight);

  await waitForGoogleFontStylesheet(renderStylesheetLinkId, RENDER_LOAD_TIMEOUT_MS);

  try {
    await document.fonts.load(fontSpec);
  } catch {
    // Apply the target family even if loading failed.
  }

  await waitForGoogleFontDocumentCheck(fontSpec, RENDER_LOAD_TIMEOUT_MS);
  await waitForGoogleFontPaintReady();
}

export async function preloadGoogleFontRenderReady(family: string, fontWeight = 400): Promise<void> {
  await ensureGoogleFontRenderReady(family, fontWeight);
}
