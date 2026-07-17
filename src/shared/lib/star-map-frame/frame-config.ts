import {
  type CanvasFramePattern,
  type CanvasFrameType,
  coerceCanvasFramePattern,
  normalizeDottedCanvasFramePattern,
} from "@/shared/lib/canvas-frame-type";

import { DEFAULT_STAR_MAP_CUSTOM_FRAME_ID, isStarMapCustomFrameId } from "./catalog";
import {
  coerceStarMapCustomFrameParams,
  defaultStarMapCustomFrameParams,
  type StarMapCustomFrameParams,
} from "./custom-frame-params";

export const STAR_MAP_FRAME_TYPES = ["none", "solid", "double", "dashed", "dotted", "custom"] as const;

export type StarMapFrameType = (typeof STAR_MAP_FRAME_TYPES)[number];

export type StarMapFrameSource = {
  builtinId: string;
  /** Per-builtin knobs (always present after coercion; unused keys stay at defaults). */
  params: StarMapCustomFrameParams;
};

/**
 * Frame drawn on top of the star map's edge, inside the element bounds (the map itself never
 * resizes). Stored as one nested object on `StarMapConfig` — config patches are shallow merges
 * (same as `mapTheme`), so callers must always write the whole object.
 */
export interface StarMapFrameConfig {
  color: string;
  /** Builtin custom-frame selection; always present after coercion (like canvas `nineSlice`). */
  custom: StarMapFrameSource;
  /** Px from the map edge to the frame's inner edge: `0` = flush outside the map, positive moves away, negative shifts inward. */
  offset: number;
  /** 0–100 */
  opacity: number;
  /** Per-type pattern fields, reusing the canvas-frame pattern model + limits. */
  pattern: CanvasFramePattern;
  strokeWidth: number;
  type: StarMapFrameType;
}

const HEX6_OR_8 = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;

export const STAR_MAP_FRAME_STROKE_WIDTH_LIMITS = { min: 1, max: 400 } as const;
/** `0` = frame flush outside the map edge; positive moves it away, negative shifts it inward. */
export const STAR_MAP_FRAME_OFFSET_LIMITS = { min: -60_000, max: 60_000 } as const;

export function isStarMapFrameType(value: unknown): value is StarMapFrameType {
  return typeof value === "string" && (STAR_MAP_FRAME_TYPES as readonly string[]).includes(value);
}

export function coerceStarMapFrameType(value: unknown): StarMapFrameType {
  return isStarMapFrameType(value) ? value : "none";
}

export function isStarMapCustomFrameType(type: unknown): boolean {
  return coerceStarMapFrameType(type) === "custom";
}

/** Maps line frame types onto canvas-frame types so pattern fields and rect specs are reused. */
export function starMapFrameTypeToCanvasFrameType(type: StarMapFrameType): CanvasFrameType | null {
  switch (type) {
    case "solid":
    case "double":
    case "dashed":
    case "dotted":
      return type;
    case "none":
    case "custom":
      return null;
  }
}

export function defaultStarMapFrameSource(): StarMapFrameSource {
  return { builtinId: DEFAULT_STAR_MAP_CUSTOM_FRAME_ID, params: defaultStarMapCustomFrameParams() };
}

export function coerceStarMapFrameSource(raw: unknown): StarMapFrameSource {
  if (raw && typeof raw === "object") {
    const record = raw as Record<string, unknown>;
    const rawBuiltinId = record.builtinId;
    const builtinId = typeof rawBuiltinId === "string" ? rawBuiltinId.trim() : "";
    const params = coerceStarMapCustomFrameParams(record.params);

    if (isStarMapCustomFrameId(builtinId)) {
      return { builtinId, params };
    }

    return { builtinId: DEFAULT_STAR_MAP_CUSTOM_FRAME_ID, params };
  }

  return defaultStarMapFrameSource();
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.round(value)));
}

function coerceStarMapFrameColor(value: unknown, fallbackColor?: string): string {
  if (typeof value === "string" && HEX6_OR_8.test(value)) {
    return value;
  }

  if (typeof fallbackColor === "string" && HEX6_OR_8.test(fallbackColor)) {
    return fallbackColor;
  }

  return "#FFFFFF";
}

/** Matches the canvas-frame default (`strokeWidth = 1%` of the box) scaled to the map width. */
export function defaultStarMapFrameStrokeWidth(mapWidth?: number): number {
  const width = typeof mapWidth === "number" && Number.isFinite(mapWidth) && mapWidth > 0 ? mapWidth : 600;

  return Math.max(1, Math.round(width * 0.01));
}

/**
 * Canonical coercion shared by the client normalizer (`normalizeStarMapConfig`) and the server
 * persistence normalizer (`normalizeStarMapConfigFields`) — both must emit identical objects or
 * editor state and stored config drift.
 */
export function coerceStarMapFrameConfig(
  raw: unknown,
  options?: { fallbackColor?: string; mapWidth?: number },
): StarMapFrameConfig {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const type = coerceStarMapFrameType(source.type);
  const pattern = coerceCanvasFramePattern(source.pattern);

  return {
    type,
    color: coerceStarMapFrameColor(source.color, options?.fallbackColor),
    opacity: clampInt(source.opacity, 0, 100, 100),
    strokeWidth: clampInt(
      source.strokeWidth,
      STAR_MAP_FRAME_STROKE_WIDTH_LIMITS.min,
      STAR_MAP_FRAME_STROKE_WIDTH_LIMITS.max,
      defaultStarMapFrameStrokeWidth(options?.mapWidth),
    ),
    offset: clampInt(source.offset, STAR_MAP_FRAME_OFFSET_LIMITS.min, STAR_MAP_FRAME_OFFSET_LIMITS.max, 0),
    pattern: type === "dotted" ? normalizeDottedCanvasFramePattern(pattern) : pattern,
    custom: coerceStarMapFrameSource(source.custom),
  };
}
