import { encodeGoogleFontTextParam } from "./encode-family";
import { getGoogleFontPreviewFamilyParam } from "./font-preview-spec";

const GOOGLE_FONTS_STYLESHEET_PROXY_PATH = "/api/google-fonts/css";

function sortFamiliesForPreviewBatch(families: readonly string[]): string[] {
  return [...new Set(families.map((family) => family.trim()).filter(Boolean))].sort((left, right) =>
    left.localeCompare(right),
  );
}

export function buildGoogleFontPreviewTextSubset(families: readonly string[]): string {
  const chars = new Set<string>();

  for (const family of families) {
    for (const char of family.trim()) {
      chars.add(char);
    }
  }

  return [...chars].join("");
}

export function buildGoogleFontPreviewBatchStylesheetHref(families: readonly string[]): string {
  const uniqueFamilies = sortFamiliesForPreviewBatch(families);

  if (uniqueFamilies.length === 0) {
    return `${GOOGLE_FONTS_STYLESHEET_PROXY_PATH}?`;
  }

  const familyParams = uniqueFamilies.map((family) => `family=${getGoogleFontPreviewFamilyParam(family)}`).join("&");
  const textParam = encodeGoogleFontTextParam(buildGoogleFontPreviewTextSubset(uniqueFamilies));

  return `${GOOGLE_FONTS_STYLESHEET_PROXY_PATH}?${familyParams}&text=${textParam}&display=swap`;
}
