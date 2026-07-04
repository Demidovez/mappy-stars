/**
 * Print-oriented poster dimensions at 300 px/inch (must stay in sync with
 * backend/src/editor/poster-dimensions.ts).
 */

export const POSTER_PX_PER_CM = 300 / 2.54;

/**
 * Maximum poster width/height in px. Sized to fit the largest supported format
 * (ISO A0 @ 300 DPI ≈ 9932×14043 px) with headroom, while keeping a single
 * rasterized poster within safe memory bounds at export time. Must stay in sync
 * with the server copy in editor/poster-dimensions.ts.
 */
export const POSTER_MAX_EDGE_PX = 16_000;

/** Minimum poster edge in px. */
export const POSTER_MIN_EDGE_PX = 1;

export const POSTER_DIMENSION_TOLERANCE_PX = 2;

export const POSTER_PRESET_CUSTOM_ID = "custom";

export interface PosterPreset {
  heightMm: number;
  id: string;
  /** Human-readable label, e.g. "A4 portrait". */
  label: string;
  widthMm: number;
}

/** ISO A0–A5, portrait and landscape. */
export const POSTER_PRESETS: readonly PosterPreset[] = [
  {
    id: "a0-portrait",
    label: "A0 portrait",
    widthMm: 841,
    heightMm: 1189,
  },
  {
    id: "a0-landscape",
    label: "A0 landscape",
    widthMm: 1189,
    heightMm: 841,
  },
  {
    id: "a1-portrait",
    label: "A1 portrait",
    widthMm: 594,
    heightMm: 841,
  },
  {
    id: "a1-landscape",
    label: "A1 landscape",
    widthMm: 841,
    heightMm: 594,
  },
  {
    id: "a2-portrait",
    label: "A2 portrait",
    widthMm: 420,
    heightMm: 594,
  },
  {
    id: "a2-landscape",
    label: "A2 landscape",
    widthMm: 594,
    heightMm: 420,
  },
  {
    id: "a3-portrait",
    label: "A3 portrait",
    widthMm: 297,
    heightMm: 420,
  },
  {
    id: "a3-landscape",
    label: "A3 landscape",
    widthMm: 420,
    heightMm: 297,
  },
  {
    id: "a4-portrait",
    label: "A4 portrait",
    widthMm: 210,
    heightMm: 297,
  },
  {
    id: "a4-landscape",
    label: "A4 landscape",
    widthMm: 297,
    heightMm: 210,
  },
  {
    id: "a5-portrait",
    label: "A5 portrait",
    widthMm: 148,
    heightMm: 210,
  },
  {
    id: "a5-landscape",
    label: "A5 landscape",
    widthMm: 210,
    heightMm: 148,
  },
];

export function mmToPosterPxPair(
  widthMm: number,
  heightMm: number,
): {
  posterHeight: number;
  posterWidth: number;
} {
  return {
    posterWidth: Math.max(
      POSTER_MIN_EDGE_PX,
      Math.min(POSTER_MAX_EDGE_PX, Math.round((widthMm / 10) * POSTER_PX_PER_CM)),
    ),
    posterHeight: Math.max(
      POSTER_MIN_EDGE_PX,
      Math.min(POSTER_MAX_EDGE_PX, Math.round((heightMm / 10) * POSTER_PX_PER_CM)),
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
  { id: "a0", label: "A0", shortEdgeMm: 841, longEdgeMm: 1189 },
  { id: "a1", label: "A1", shortEdgeMm: 594, longEdgeMm: 841 },
  { id: "a2", label: "A2", shortEdgeMm: 420, longEdgeMm: 594 },
  { id: "a3", label: "A3", shortEdgeMm: 297, longEdgeMm: 420 },
  { id: "a4", label: "A4", shortEdgeMm: 210, longEdgeMm: 297 },
  { id: "a5", label: "A5", shortEdgeMm: 148, longEdgeMm: 210 },
] as const;

export type PosterFormatBaseId = (typeof POSTER_FORMAT_BASES)[number]["id"];

export type PosterFormatMatch =
  | { kind: "custom" }
  | {
      kind: "format";
      portrait: boolean;
      spec: (typeof POSTER_FORMAT_BASES)[number];
    };

export function posterMmForFormatBase(
  spec: { longEdgeMm: number; shortEdgeMm: number },
  portrait: boolean,
): { heightMm: number; widthMm: number } {
  return portrait
    ? { widthMm: spec.shortEdgeMm, heightMm: spec.longEdgeMm }
    : { widthMm: spec.longEdgeMm, heightMm: spec.shortEdgeMm };
}

export function matchPosterToFormatBase(posterWidth: number, posterHeight: number): PosterFormatMatch {
  const tol = POSTER_DIMENSION_TOLERANCE_PX;

  for (const spec of POSTER_FORMAT_BASES) {
    const port = mmToPosterPxPair(spec.shortEdgeMm, spec.longEdgeMm);
    const land = mmToPosterPxPair(spec.longEdgeMm, spec.shortEdgeMm);

    if (Math.abs(posterWidth - port.posterWidth) <= tol && Math.abs(posterHeight - port.posterHeight) <= tol) {
      return { kind: "format", spec, portrait: true };
    }

    if (Math.abs(posterWidth - land.posterWidth) <= tol && Math.abs(posterHeight - land.posterHeight) <= tol) {
      return { kind: "format", spec, portrait: false };
    }
  }

  return { kind: "custom" };
}

export function findPosterFormatBaseById(id: string): (typeof POSTER_FORMAT_BASES)[number] | undefined {
  return POSTER_FORMAT_BASES.find((s) => s.id === id);
}

export function cmToPosterPxPair(
  widthCm: number,
  heightCm: number,
): {
  posterHeight: number;
  posterWidth: number;
} {
  return mmToPosterPxPair(widthCm * 10, heightCm * 10);
}

export function posterPxToCm(edgePx: number): number {
  return edgePx / POSTER_PX_PER_CM;
}

export function findMatchingPresetId(posterWidth: number, posterHeight: number): string {
  const tol = POSTER_DIMENSION_TOLERANCE_PX;

  for (const preset of POSTER_PRESETS) {
    const { posterWidth: w, posterHeight: h } = mmToPosterPxPair(preset.widthMm, preset.heightMm);

    if (Math.abs(posterWidth - w) <= tol && Math.abs(posterHeight - h) <= tol) {
      return preset.id;
    }
  }

  return POSTER_PRESET_CUSTOM_ID;
}
