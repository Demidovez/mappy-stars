export const DOTTED_GAP_SLIDER = {
  min: 0,
  max: 500,
} as const;

const DOTTED_GAP_PERCENT_MIN = 100;

export function clampDottedGapSlider(value: number): number {
  return Math.min(DOTTED_GAP_SLIDER.max, Math.max(DOTTED_GAP_SLIDER.min, Math.round(value)));
}

export function dottedGapPercentFromSlider(sliderValue: number): number {
  return clampDottedGapSlider(sliderValue) + DOTTED_GAP_PERCENT_MIN;
}

export function migrateLegacyDottedGapPercent(legacyPercent: number): number {
  return clampDottedGapSlider(Math.round(legacyPercent) - DOTTED_GAP_PERCENT_MIN);
}
