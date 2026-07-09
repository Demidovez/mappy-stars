import type { CanvasFrameType } from "./canvas-frame-type";

export type CanvasFramePatternField = "dashLength" | "dotSize" | "gap" | "lineGap" | "lineWeight";

export interface CanvasFramePattern {
  /** dashed: dash length as % of average rect dimension. */
  dashLength: number;
  /** dash-dot (reserved): dot diameter as % of stroke width. */
  dotSize: number;
  /** dashed / dotted: spacing scale. */
  gap: number;
  /** double: gap between lines as % of stroke width. */
  lineGap: number;
  /** double: each line thickness as % of stroke width. */
  lineWeight: number;
}

export const DEFAULT_CANVAS_FRAME_PATTERN: CanvasFramePattern = {
  dashLength: 8,
  gap: 45,
  dotSize: 35,
  lineWeight: 30,
  lineGap: 20,
};

export const CANVAS_FRAME_PATTERN_FIELDS_BY_TYPE: Record<CanvasFrameType, CanvasFramePatternField[]> = {
  solid: [],
  dashed: ["dashLength", "gap"],
  dotted: ["gap"],
  double: ["lineWeight", "lineGap"],
  "nine-slice": [],
};

export const CANVAS_FRAME_PATTERN_FIELD_LIMITS: Record<
  CanvasFramePatternField,
  { defaultValue: number; max: number; min: number }
> = {
  dashLength: { min: 2, max: 40, defaultValue: DEFAULT_CANVAS_FRAME_PATTERN.dashLength },
  gap: { min: 10, max: 200, defaultValue: DEFAULT_CANVAS_FRAME_PATTERN.gap },
  dotSize: { min: 10, max: 100, defaultValue: DEFAULT_CANVAS_FRAME_PATTERN.dotSize },
  lineWeight: { min: 15, max: 45, defaultValue: DEFAULT_CANVAS_FRAME_PATTERN.lineWeight },
  lineGap: { min: 5, max: 60, defaultValue: DEFAULT_CANVAS_FRAME_PATTERN.lineGap },
};

function clampPatternField(field: CanvasFramePatternField, value: unknown): number {
  const { min, max, defaultValue } = CANVAS_FRAME_PATTERN_FIELD_LIMITS[field];

  if (typeof value !== "number" || !Number.isFinite(value)) {
    return defaultValue;
  }

  return Math.min(max, Math.max(min, Math.round(value)));
}

export function coerceCanvasFramePattern(raw: unknown): CanvasFramePattern {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  return {
    dashLength: clampPatternField("dashLength", source.dashLength),
    gap: clampPatternField("gap", source.gap),
    dotSize: clampPatternField("dotSize", source.dotSize),
    lineWeight: clampPatternField("lineWeight", source.lineWeight),
    lineGap: clampPatternField("lineGap", source.lineGap),
  };
}
