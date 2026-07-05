export const DEFAULT_TEXT_FONT_WEIGHT = 400;

export const FONT_WEIGHT_OPTIONS = [
  { label: "100 Thin", value: 100 },
  { label: "200 Extra Light", value: 200 },
  { label: "300 Light", value: 300 },
  { label: "400 Regular", value: 400 },
  { label: "500 Medium", value: 500 },
  { label: "600 Semi Bold", value: 600 },
  { label: "700 Bold", value: 700 },
  { label: "800 Extra Bold", value: 800 },
  { label: "900 Black", value: 900 },
] as const;

export type FontWeightOptionValue = (typeof FONT_WEIGHT_OPTIONS)[number]["value"];

export function normalizeTextFontWeight(fontWeight: number | undefined): FontWeightOptionValue {
  if (fontWeight === undefined || !Number.isFinite(fontWeight)) {
    return DEFAULT_TEXT_FONT_WEIGHT;
  }

  return Math.min(900, Math.max(100, Math.round(fontWeight / 100) * 100)) as FontWeightOptionValue;
}

export function fontWeightOptionLabel(fontWeight: number): string {
  const normalized = normalizeTextFontWeight(fontWeight);

  return FONT_WEIGHT_OPTIONS.find((option) => option.value === normalized)?.label ?? `${normalized}`;
}
