/**
 * Per-builtin parameters for custom star-map frames (e.g. Star Wreath star size).
 * Always coerced onto `frame.custom.params` so editor and export share one shape.
 */

export const STAR_MAP_CUSTOM_FRAME_STAR_SIZE_LIMITS = { min: 50, max: 200, default: 100 } as const;

/** Attribute marking scalable parts inside `public/star-map-frames/` artwork. */
export const STAR_MAP_CUSTOM_FRAME_PART_ATTR = "data-star-map-part";

export type StarMapCustomFrameParams = {
  /** Percent of the baked-in star glyph size (100 = asset as authored). */
  starSize: number;
};

export type StarMapCustomFrameParamKey = keyof StarMapCustomFrameParams;

export type StarMapCustomFrameParamDef = {
  readonly defaultValue: number;
  readonly key: StarMapCustomFrameParamKey;
  readonly label: string;
  readonly max: number;
  readonly min: number;
};

/** Param schema for Star Wreath (`frame-map-4`); referenced from the catalog entry. */
export const STAR_WREATH_PARAM_DEFS: readonly StarMapCustomFrameParamDef[] = [
  {
    key: "starSize",
    label: "Star size (%)",
    min: STAR_MAP_CUSTOM_FRAME_STAR_SIZE_LIMITS.min,
    max: STAR_MAP_CUSTOM_FRAME_STAR_SIZE_LIMITS.max,
    defaultValue: STAR_MAP_CUSTOM_FRAME_STAR_SIZE_LIMITS.default,
  },
];

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.round(value)));
}

export function defaultStarMapCustomFrameParams(): StarMapCustomFrameParams {
  return { starSize: STAR_MAP_CUSTOM_FRAME_STAR_SIZE_LIMITS.default };
}

export function coerceStarMapCustomFrameParams(raw: unknown): StarMapCustomFrameParams {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  return {
    starSize: clampInt(
      source.starSize,
      STAR_MAP_CUSTOM_FRAME_STAR_SIZE_LIMITS.min,
      STAR_MAP_CUSTOM_FRAME_STAR_SIZE_LIMITS.max,
      STAR_MAP_CUSTOM_FRAME_STAR_SIZE_LIMITS.default,
    ),
  };
}

/**
 * How far past each edge of the custom-frame target box (as a fraction of that box's side)
 * scaled-up star glyphs can extend. At 100% tips sit near the asset viewBox edge; scaling a
 * star around its center pushes tips outward by ~(scale-1) × half-star-size (~7% of the box).
 */
export function starMapCustomFrameOverflowFraction(params: StarMapCustomFrameParams): number {
  const scale = params.starSize / 100;

  if (scale <= 1) {
    return 0;
  }

  // Slightly above measured half-star/viewBox (~0.064) so 200% does not kiss the clip edge.
  const starHalfFraction = 0.07;

  return (scale - 1) * starHalfFraction;
}

/**
 * Applies `params` to marked parts in a custom-frame SVG (after tint, before strip/embed).
 * Star Wreath: scales each `data-star-map-part="star"` group around its `data-cx`/`data-cy`
 * (path-space pivots inside the inkscape transform group). At 100% removes any prior transform
 * so markup matches the authored asset.
 */
export function applyStarMapCustomFrameParams(svg: string, params: StarMapCustomFrameParams): string {
  const scale = params.starSize / 100;
  const partPattern = new RegExp(`<g(\\s[^>]*\\b${STAR_MAP_CUSTOM_FRAME_PART_ATTR}="star"[^>]*)>`, "gi");

  return svg.replace(partPattern, (match, attrs: string) => {
    const cxMatch = attrs.match(/\bdata-cx="([^"]+)"/i);
    const cyMatch = attrs.match(/\bdata-cy="([^"]+)"/i);
    const cx = Number(cxMatch?.[1]);
    const cy = Number(cyMatch?.[1]);

    if (!Number.isFinite(cx) || !Number.isFinite(cy)) {
      return match;
    }

    const cleanAttrs = attrs.replace(/\s*\btransform\s*=\s*("[^"]*"|'[^']*')/gi, "");

    if (scale === 1) {
      return `<g${cleanAttrs}>`;
    }

    const transform = `translate(${cx},${cy}) scale(${scale}) translate(${-cx},${-cy})`;

    return `<g${cleanAttrs} transform="${transform}">`;
  });
}
