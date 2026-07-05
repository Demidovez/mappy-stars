import { encodeGoogleFontFamilyParam, encodeGoogleFontTextParam } from "./encode-family";

export function buildGoogleFontPreviewCssUrl(family: string): string {
  const familyParam = encodeGoogleFontFamilyParam(family);
  const textParam = encodeGoogleFontTextParam(family);

  return `https://fonts.googleapis.com/css2?family=${familyParam}&text=${textParam}&display=swap`;
}

export function buildGoogleFontRenderCssUrl(family: string, fontWeight?: number): string {
  const familyParam = encodeGoogleFontFamilyParam(family);

  if (fontWeight !== undefined && Number.isFinite(fontWeight)) {
    return `https://fonts.googleapis.com/css2?family=${familyParam}:wght@${fontWeight}&display=swap`;
  }

  return `https://fonts.googleapis.com/css2?family=${familyParam}&display=swap`;
}
