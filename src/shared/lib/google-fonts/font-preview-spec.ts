import previewSampleText from "@/shared/data/google-font-preview-sample-text.json";

import { encodeGoogleFontFamilyParam } from "./encode-family";

/** Fonts whose default CSS2 request needs an explicit axis (no regular 400). */
const PREVIEW_FAMILY_PARAMS: Record<string, string> = {
  Buda: "Buda:wght@300",
  Molle: "Molle:ital@1",
  Sunflower: "Sunflower:wght@500",
  UnifrakturCook: "UnifrakturCook:wght@700",
};

export function getGoogleFontPreviewFamilyParam(family: string): string {
  const trimmed = family.trim();

  return PREVIEW_FAMILY_PARAMS[trimmed] ?? encodeGoogleFontFamilyParam(trimmed);
}

/** Sample glyphs for preview SVG generation when the family name itself is not renderable. */
export function getGoogleFontPreviewSampleText(family: string): string {
  const trimmed = family.trim();

  if (trimmed in previewSampleText) {
    return previewSampleText[trimmed as keyof typeof previewSampleText];
  }

  return trimmed;
}
