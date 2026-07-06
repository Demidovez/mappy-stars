import { hasGoogleFontPreviewSvg } from "./preview-svg-manifest";
import { googleFontPreviewSvgUrl } from "./preview-svg-url";
import { isUsablePreviewSvgMarkup } from "./preview-svg-usability";

const previewSvgCache = new Map<string, string>();
const failedPreviewUrls = new Set<string>();

function normalizePreviewSvgMarkup(svg: string): string {
  return svg.replace(/fill="[^"]*"/, 'fill="currentColor"');
}

export async function fetchGoogleFontPreviewSvg(family: string): Promise<null | string> {
  const url = googleFontPreviewSvgUrl(family);

  if (failedPreviewUrls.has(url)) {
    return null;
  }

  const cached = previewSvgCache.get(url);

  if (cached) {
    return cached;
  }

  if (!(await hasGoogleFontPreviewSvg(family))) {
    failedPreviewUrls.add(url);

    return null;
  }

  const response = await fetch(url);

  if (!response.ok) {
    failedPreviewUrls.add(url);

    return null;
  }

  const themedSvg = normalizePreviewSvgMarkup(await response.text());

  if (!isUsablePreviewSvgMarkup(themedSvg)) {
    failedPreviewUrls.add(url);

    return null;
  }

  previewSvgCache.set(url, themedSvg);

  return themedSvg;
}

/** @internal Test helper */
export function resetGoogleFontPreviewSvgCacheForTests(): void {
  previewSvgCache.clear();
  failedPreviewUrls.clear();
}
