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

/**
 * One ISO row per format in the inspector size list; portrait vs landscape is toggled separately.
 * `shortEdgeMm` × `longEdgeMm` is the ISO portrait sheet (width × height in mm).
 */
export const POSTER_FORMAT_BASES = [
  { id: "a0", i18nKey: "posterFormatA0", shortEdgeMm: 841, longEdgeMm: 1189 },
  { id: "a1", i18nKey: "posterFormatA1", shortEdgeMm: 594, longEdgeMm: 841 },
  { id: "a2", i18nKey: "posterFormatA2", shortEdgeMm: 420, longEdgeMm: 594 },
  { id: "a3", i18nKey: "posterFormatA3", shortEdgeMm: 297, longEdgeMm: 420 },
  { id: "a4", i18nKey: "posterFormatA4", shortEdgeMm: 210, longEdgeMm: 297 },
  { id: "a5", i18nKey: "posterFormatA5", shortEdgeMm: 148, longEdgeMm: 210 },
] as const;

export type PosterFormatBaseId = (typeof POSTER_FORMAT_BASES)[number]["id"];

export type PosterFormatMatch =
  | {
      kind: "format";
      spec: (typeof POSTER_FORMAT_BASES)[number];
      portrait: boolean;
    }
  | { kind: "custom" };

export function posterMmForFormatBase(
  spec: { shortEdgeMm: number; longEdgeMm: number },
  portrait: boolean,
): { widthMm: number; heightMm: number } {
  return portrait
    ? { widthMm: spec.shortEdgeMm, heightMm: spec.longEdgeMm }
    : { widthMm: spec.longEdgeMm, heightMm: spec.shortEdgeMm };
}

export function matchPosterToFormatBase(
  posterWidth: number,
  posterHeight: number,
): PosterFormatMatch {
  const tol = POSTER_DIMENSION_TOLERANCE_PX;

  for (const spec of POSTER_FORMAT_BASES) {
    const port = mmToPosterPxPair(spec.shortEdgeMm, spec.longEdgeMm);
    const land = mmToPosterPxPair(spec.longEdgeMm, spec.shortEdgeMm);

    if (
      Math.abs(posterWidth - port.posterWidth) <= tol &&
      Math.abs(posterHeight - port.posterHeight) <= tol
    ) {
      return { kind: "format", spec, portrait: true };
    }

    if (
      Math.abs(posterWidth - land.posterWidth) <= tol &&
      Math.abs(posterHeight - land.posterHeight) <= tol
    ) {
      return { kind: "format", spec, portrait: false };
    }
  }

  return { kind: "custom" };
}

export function findPosterFormatBaseById(
  id: string,
): (typeof POSTER_FORMAT_BASES)[number] | undefined {
  return POSTER_FORMAT_BASES.find((s) => s.id === id);
}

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
