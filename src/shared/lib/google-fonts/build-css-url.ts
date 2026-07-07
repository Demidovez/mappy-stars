import { encodeGoogleFontFamilyParam, encodeGoogleFontTextParam } from "./encode-family";
import { getGoogleFontPreviewFamilyParam } from "./font-preview-spec";
import {
  buildGoogleFontPreviewBatchStylesheetHref,
  buildGoogleFontPreviewTextSubset,
} from "./preview-batch-stylesheet-href";

export { buildGoogleFontPreviewBatchStylesheetHref, buildGoogleFontPreviewTextSubset };

const GOOGLE_FONTS_CSS_ORIGIN = "https://fonts.googleapis.com/css2";
const GOOGLE_FONTS_STYLESHEET_PROXY_PATH = "/api/google-fonts/css";

function buildGoogleFontStylesheetProxyHref(query: string): string {
  return `${GOOGLE_FONTS_STYLESHEET_PROXY_PATH}?${query}`;
}

export function buildGoogleFontPreviewCssUrl(family: string): string {
  const familyParam = encodeGoogleFontFamilyParam(family);
  const textParam = encodeGoogleFontTextParam(family);

  return `${GOOGLE_FONTS_CSS_ORIGIN}?family=${familyParam}&text=${textParam}&display=swap`;
}

/** Same-origin stylesheet href for the browser (avoids CSP blocks on fonts.googleapis.com). */
export function buildGoogleFontPreviewStylesheetHref(family: string): string {
  const familyParam = getGoogleFontPreviewFamilyParam(family);
  const textParam = encodeGoogleFontTextParam(family);

  return buildGoogleFontStylesheetProxyHref(`family=${familyParam}&text=${textParam}&display=swap`);
}

export function buildGoogleFontRenderCssUrl(family: string, fontWeight?: number): string {
  return `${GOOGLE_FONTS_CSS_ORIGIN}?${buildGoogleFontRenderCssQuery(family, fontWeight)}`;
}

export function buildGoogleFontRenderCssQuery(family: string, fontWeight?: number): string {
  const familyParam = encodeGoogleFontFamilyParam(family);

  if (fontWeight !== undefined && Number.isFinite(fontWeight)) {
    return `family=${familyParam}:wght@${fontWeight}&display=swap`;
  }

  return `family=${familyParam}&display=swap`;
}

/** Same-origin stylesheet href for the browser (avoids CSP blocks on fonts.googleapis.com). */
export function buildGoogleFontRenderStylesheetHref(family: string, fontWeight?: number): string {
  const familyParam = encodeGoogleFontFamilyParam(family);

  if (fontWeight !== undefined && Number.isFinite(fontWeight)) {
    return buildGoogleFontStylesheetProxyHref(`family=${familyParam}:wght@${fontWeight}&display=swap`);
  }

  return buildGoogleFontStylesheetProxyHref(`family=${familyParam}&display=swap`);
}
