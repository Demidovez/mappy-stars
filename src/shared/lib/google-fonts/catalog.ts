import googleFontFamiliesJson from "@/shared/data/google-font-families.json";

export const GOOGLE_FONT_FAMILIES: readonly string[] = googleFontFamiliesJson.fonts;

export function filterGoogleFontFamilies(families: readonly string[], query: string): string[] {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return [...families];
  }

  return families.filter((family) => family.toLowerCase().includes(normalizedQuery));
}
