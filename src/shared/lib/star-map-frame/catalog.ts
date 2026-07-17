import { STAR_WREATH_PARAM_DEFS, type StarMapCustomFrameParamDef } from "./custom-frame-params";

import type { StarMapShape } from "@/shared/lib/star-map-config";

/**
 * Id of a builtin star-map frame. Kept as `string` (not a fixed union) so new frames can be
 * added to {@link STAR_MAP_CUSTOM_FRAMES} without widening a type — validity is checked at
 * runtime by {@link isStarMapCustomFrameId} against the catalog.
 */
export type StarMapCustomFrameId = string;

/**
 * Decorative frame drawn around the star map itself (not the poster — that's the canvas frame).
 * Unlike canvas-frame 9-slice assets, these are full artworks scaled uniformly to the map box,
 * so each asset only fits the map shapes it was drawn for (`shapes`).
 *
 * To add a new frame, run these in order (same pipeline as `frame-shape/catalog.ts`, minus the
 * 9-slice measuring step):
 * 1. `scripts/normalize-frame-shape.mjs <raw.svg> public/star-map-frames/frame-map-N.svg`
 * 2. `scripts/crop-frame-shape-margin.mjs public/star-map-frames/frame-map-N.svg`
 * 3. `scripts/strip-frame-shape-cruft.mjs public/star-map-frames/frame-map-N.svg`
 * Then add an entry below with the map shapes the artwork supports.
 */
export type StarMapCustomFrame = {
  /** Normalized file in `public/star-map-frames/`, scaled uniformly to the map box. */
  readonly fileName: string;
  /**
   * Transparent hole radius as a fraction of half the artwork viewBox side (median over angles).
   * Offset anchors this hole edge — at `0` the inner ink sits flush outside the map — so the
   * target box is sized to `mapSide / holeFraction` rather than matching the viewBox outer edge.
   */
  readonly holeFraction: number;
  readonly id: StarMapCustomFrameId;
  readonly label: string;
  /** Map shapes this artwork was drawn for; the frame renders only on these shapes. */
  readonly shapes: readonly StarMapShape[];
  /**
   * Inspector-facing knobs for this artwork (e.g. Star Wreath star size). Empty / omitted means
   * only the shared custom-frame fields (color, opacity, offset) apply.
   */
  readonly paramsSchema?: readonly StarMapCustomFrameParamDef[];
};

export const STAR_MAP_CUSTOM_FRAMES: readonly StarMapCustomFrame[] = [
  {
    id: "frame-map-1",
    label: "Bold Brush",
    fileName: "frame-map-1.svg",
    shapes: ["circle"],
    holeFraction: 0.856,
  },
  {
    id: "frame-map-2",
    label: "Pencil Sketch",
    fileName: "frame-map-2.svg",
    shapes: ["circle"],
    holeFraction: 0.958,
  },
  {
    id: "frame-map-3",
    label: "Charcoal Ring",
    fileName: "frame-map-3.svg",
    shapes: ["circle"],
    holeFraction: 0.895,
  },
  {
    id: "frame-map-4",
    label: "Star Wreath",
    fileName: "frame-map-4.svg",
    shapes: ["circle"],
    holeFraction: 0.809,
    paramsSchema: STAR_WREATH_PARAM_DEFS,
  },
  {
    id: "frame-map-5",
    label: "Inked Orbit",
    fileName: "frame-map-5.svg",
    shapes: ["circle"],
    holeFraction: 0.88,
  },
  {
    id: "frame-map-6",
    label: "Ornament Wreath",
    fileName: "frame-map-6.svg",
    shapes: ["circle"],
    holeFraction: 0.698,
  },
];

export const DEFAULT_STAR_MAP_CUSTOM_FRAME_ID: StarMapCustomFrameId = STAR_MAP_CUSTOM_FRAMES[0]?.id ?? "";

export function isStarMapCustomFrameId(value: unknown): value is StarMapCustomFrameId {
  return typeof value === "string" && STAR_MAP_CUSTOM_FRAMES.some((frame) => frame.id === value);
}

export function findStarMapCustomFrame(id: string): StarMapCustomFrame | undefined {
  return STAR_MAP_CUSTOM_FRAMES.find((frame) => frame.id === id);
}

/** Hole fraction for sizing the custom-frame target box; `1` when the id is unknown. */
export function starMapCustomFrameHoleFraction(builtinId: string): number {
  return findStarMapCustomFrame(builtinId)?.holeFraction ?? 1;
}

/** Param defs for the inspector; empty when the builtin has no per-frame knobs. */
export function getStarMapCustomFrameParamDefs(builtinId: string): readonly StarMapCustomFrameParamDef[] {
  return findStarMapCustomFrame(builtinId)?.paramsSchema ?? [];
}

export function starMapCustomFramesForShape(shape: StarMapShape): readonly StarMapCustomFrame[] {
  return STAR_MAP_CUSTOM_FRAMES.filter((frame) => frame.shapes.includes(shape));
}

export function starMapFramePublicPath(fileName: string): string {
  return `/star-map-frames/${fileName}`;
}

/**
 * The single eligibility gate for custom star-map frames, shared by the editor preview, the
 * server export renderer, the export-credit detector, and the inspector incompatibility warning.
 * Non-null only when the config asks for a custom frame that exists AND supports the map shape —
 * i.e. exactly when the frame actually renders (and only then is the export addon charged).
 */
export function resolveRenderableStarMapCustomFrame(
  frame: { custom: { builtinId: string }; type: string },
  shape: StarMapShape,
): null | StarMapCustomFrame {
  if (frame.type !== "custom") {
    return null;
  }

  const found = findStarMapCustomFrame(frame.custom.builtinId);

  if (!found?.shapes.includes(shape)) {
    return null;
  }

  return found;
}
