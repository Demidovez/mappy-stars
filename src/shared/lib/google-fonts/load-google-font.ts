import { buildGoogleFontPreviewStylesheetHref, buildGoogleFontRenderStylesheetHref } from "./build-css-url";
import { googleFontLinkId } from "./encode-family";

const injectedLinkIds = new Set<string>();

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
}
