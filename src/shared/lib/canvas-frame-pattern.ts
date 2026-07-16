import {
  clampDottedGapSlider,
  dottedGapPercentFromSlider,
  migrateLegacyDottedGapPercent,
} from "./canvas-frame-dotted-gap";

export type CanvasFramePatternField = "dashLength" | "dotSize" | "gap" | "lineGap" | "lineWeight";

export {
  DOTTED_GAP_SLIDER,
  clampDottedGapSlider,
  dottedGapPercentFromSlider,
  migrateLegacyDottedGapPercent,
} from "./canvas-frame-dotted-gap";

export interface CanvasFramePattern {
  /** dashed: dash length as % of average rect dimension. */
  dashLength: number;
  /** dash-dot (reserved): dot diameter as % of stroke width. */
  dotSize: number;
  /** dashed: gap as % of dash length. dotted (offset): slider 0–500 where 0 = 100% spacing. */
  gap: number;
  /** double: gap between lines as % of stroke width. */
  lineGap: number;
  /** double: each line thickness as % of stroke width. */
  lineWeight: number;
  /** dotted: when true, `gap` is a slider offset (0 = 100% spacing, 500 = 600%). */
  gapOffset?: boolean;
}

export function canvasFrameDottedGapSliderValue(pattern: CanvasFramePattern): number {
  if (pattern.gapOffset) {
    return clampDottedGapSlider(pattern.gap);
  }

  return migrateLegacyDottedGapPercent(pattern.gap);
}

export function canvasFrameDottedGapPercent(pattern: CanvasFramePattern): number {
  return dottedGapPercentFromSlider(canvasFrameDottedGapSliderValue(pattern));
}

export function normalizeDottedCanvasFramePattern(pattern: CanvasFramePattern): CanvasFramePattern {
  const gap = canvasFrameDottedGapSliderValue(pattern);

  return {
    ...pattern,
    gap,
    gapOffset: true,
  };
}

export const DEFAULT_CANVAS_FRAME_PATTERN: CanvasFramePattern = {
  dashLength: 8,
  gap: 45,
  // Explicit false keeps freshly created patterns byte-identical to what
  // coerceCanvasFramePattern emits, so create → coerce round-trips cleanly.
  gapOffset: false,
  dotSize: 35,
  lineWeight: 30,
  lineGap: 20,
};

export const CANVAS_FRAME_PATTERN_FIELD_LIMITS: Record<
  CanvasFramePatternField,
  { defaultValue: number; max: number; min: number }
> = {
  dashLength: { min: 2, max: 40, defaultValue: DEFAULT_CANVAS_FRAME_PATTERN.dashLength },
  gap: { min: 0, max: 500, defaultValue: DEFAULT_CANVAS_FRAME_PATTERN.gap },
  dotSize: { min: 10, max: 100, defaultValue: DEFAULT_CANVAS_FRAME_PATTERN.dotSize },
  lineWeight: { min: 15, max: 45, defaultValue: DEFAULT_CANVAS_FRAME_PATTERN.lineWeight },
  lineGap: { min: 0, max: 200, defaultValue: DEFAULT_CANVAS_FRAME_PATTERN.lineGap },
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
    gapOffset: source.gapOffset === true,
    dotSize: clampPatternField("dotSize", source.dotSize),
    lineWeight: clampPatternField("lineWeight", source.lineWeight),
    lineGap: clampPatternField("lineGap", source.lineGap),
  };
}
