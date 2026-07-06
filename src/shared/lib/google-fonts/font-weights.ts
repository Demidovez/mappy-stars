import googleFontWeightsJson from "@/shared/data/google-font-weights.json";

import { FONT_WEIGHT_OPTIONS, normalizeTextFontWeight } from "../font-weight";

import { GOOGLE_FONT_FAMILIES } from "./catalog";

const GOOGLE_FONT_WEIGHTS = googleFontWeightsJson.weights as Record<string, readonly number[]>;
const GOOGLE_FONT_FAMILY_SET = new Set(GOOGLE_FONT_FAMILIES);
const ALL_STANDARD_WEIGHTS = FONT_WEIGHT_OPTIONS.map((option) => option.value);

export function getGoogleFontSupportedWeights(family: string): readonly number[] {
  const trimmed = family.trim();

  if (!trimmed) {
    return [400];
  }

  const catalogWeights = GOOGLE_FONT_WEIGHTS[trimmed];

  if (catalogWeights) {
    return catalogWeights;
  }

  if (!GOOGLE_FONT_FAMILY_SET.has(trimmed)) {
    return ALL_STANDARD_WEIGHTS;
  }

  return [400];
}

export function snapGoogleFontWeight(family: string, fontWeight: number | undefined): number {
  const supported = getGoogleFontSupportedWeights(family);
  const target = normalizeTextFontWeight(fontWeight);

  if (supported.includes(target)) {
    return target;
  }

  return supported.reduce((closest, weight) =>
    Math.abs(weight - target) < Math.abs(closest - target) ? weight : closest,
  );
}

export function getGoogleFontWeightOptions(family: string) {
  const supported = new Set(getGoogleFontSupportedWeights(family));

  return FONT_WEIGHT_OPTIONS.filter((option) => supported.has(option.value));
}

export function getGoogleFontWeightOptionsForFamilies(families: readonly string[]) {
  const trimmedFamilies = [...new Set(families.map((family) => family.trim()).filter(Boolean))];

  if (trimmedFamilies.length === 0) {
    return [...FONT_WEIGHT_OPTIONS];
  }

  let intersection: null | number[] = null;

  for (const family of trimmedFamilies) {
    const weights = [...getGoogleFontSupportedWeights(family)];

    intersection = intersection === null ? weights : intersection.filter((weight) => weights.includes(weight));
  }

  const supported = new Set(intersection ?? []);
  const options = FONT_WEIGHT_OPTIONS.filter((option) => supported.has(option.value));

  return options.length > 0 ? options : [...FONT_WEIGHT_OPTIONS];
}

export function snapGoogleFontWeightForFamilies(families: readonly string[], fontWeight: number | undefined): number {
  const options = getGoogleFontWeightOptionsForFamilies(families);
  const supported = options.map((option) => option.value);
  const target = normalizeTextFontWeight(fontWeight);

  if (supported.includes(target)) {
    return target;
  }

  return supported.reduce((closest, weight) =>
    Math.abs(weight - target) < Math.abs(closest - target) ? weight : closest,
  );
}
