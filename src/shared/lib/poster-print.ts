/**
 * Print-oriented poster dimensions at 300 px/inch (must stay in sync with
 * backend/src/editor/poster-dimensions.ts).
 */

export const POSTER_PX_PER_CM = 300 / 2.54;

/** Maximum poster width/height in px (API persistence; large prints). */
export const POSTER_MAX_EDGE_PX = 100_000;

/** Minimum poster edge in px. */
export const POSTER_MIN_EDGE_PX = 1;

export const POSTER_DIMENSION_TOLERANCE_PX = 2;

export const POSTER_PRESET_CUSTOM_ID = "custom";

export interface PosterPreset {
  id: string;
  /** Key in i18n dictionaries (e.g. posterPresetA4Portrait). */
  i18nKey: string;
  widthMm: number;
  heightMm: number;
}

/** ISO A0–A5, portrait and landscape. */
export const POSTER_PRESETS: readonly PosterPreset[] = [
  {
    id: "a0-portrait",
    i18nKey: "posterPresetA0Portrait",
    widthMm: 841,
    heightMm: 1189,
  },
  {
    id: "a0-landscape",
    i18nKey: "posterPresetA0Landscape",
    widthMm: 1189,
    heightMm: 841,
  },
  {
    id: "a1-portrait",
    i18nKey: "posterPresetA1Portrait",
    widthMm: 594,
    heightMm: 841,
  },
  {
    id: "a1-landscape",
    i18nKey: "posterPresetA1Landscape",
    widthMm: 841,
    heightMm: 594,
  },
  {
    id: "a2-portrait",
    i18nKey: "posterPresetA2Portrait",
    widthMm: 420,
    heightMm: 594,
  },
  {
    id: "a2-landscape",
    i18nKey: "posterPresetA2Landscape",
    widthMm: 594,
    heightMm: 420,
  },
  {
    id: "a3-portrait",
    i18nKey: "posterPresetA3Portrait",
    widthMm: 297,
    heightMm: 420,
  },
  {
    id: "a3-landscape",
    i18nKey: "posterPresetA3Landscape",
    widthMm: 420,
    heightMm: 297,
  },
  {
    id: "a4-portrait",
    i18nKey: "posterPresetA4Portrait",
    widthMm: 210,
    heightMm: 297,
  },
  {
    id: "a4-landscape",
    i18nKey: "posterPresetA4Landscape",
    widthMm: 297,
    heightMm: 210,
  },
  {
    id: "a5-portrait",
    i18nKey: "posterPresetA5Portrait",
    widthMm: 148,
    heightMm: 210,
  },
  {
    id: "a5-landscape",
    i18nKey: "posterPresetA5Landscape",
    widthMm: 210,
    heightMm: 148,
  },
];

export function mmToPosterPxPair(
  widthMm: number,
  heightMm: number,
): {
  posterWidth: number;
  posterHeight: number;
} {
  return {
    posterWidth: Math.max(
      POSTER_MIN_EDGE_PX,
      Math.min(
        POSTER_MAX_EDGE_PX,
        Math.round((widthMm / 10) * POSTER_PX_PER_CM),
      ),
    ),
    posterHeight: Math.max(
      POSTER_MIN_EDGE_PX,
      Math.min(
        POSTER_MAX_EDGE_PX,
        Math.round((heightMm / 10) * POSTER_PX_PER_CM),
      ),
    ),
  };
}

/** Default poster canvas for new projects (ISO A3 portrait @ 300 DPI). */
export const DEFAULT_NEW_PROJECT_POSTER_PX = mmToPosterPxPair(297, 420);

export function cmToPosterPxPair(
  widthCm: number,
  heightCm: number,
): {
  posterWidth: number;
  posterHeight: number;
} {
  return mmToPosterPxPair(widthCm * 10, heightCm * 10);
}

export function posterPxToCm(edgePx: number): number {
  return edgePx / POSTER_PX_PER_CM;
}

export function findMatchingPresetId(
  posterWidth: number,
  posterHeight: number,
): string {
  const tol = POSTER_DIMENSION_TOLERANCE_PX;

  for (const preset of POSTER_PRESETS) {
    const { posterWidth: w, posterHeight: h } = mmToPosterPxPair(
      preset.widthMm,
      preset.heightMm,
    );

    if (Math.abs(posterWidth - w) <= tol && Math.abs(posterHeight - h) <= tol) {
      return preset.id;
    }
  }

  return POSTER_PRESET_CUSTOM_ID;
}
