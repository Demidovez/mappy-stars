import {
  CANVAS_FRAME_PATTERN_FIELD_LIMITS,
  canvasFrameDottedGapSliderValue,
  type CanvasFramePattern,
  type CanvasFramePatternField,
  type CanvasFrameType,
  DOTTED_GAP_SLIDER,
} from "@/shared/lib/canvas-frame-type";

const PATTERN_FIELD_LABEL_KEYS: Record<CanvasFramePatternField, string> = {
  dashLength: "Dash length",
  gap: "Gap between dashes",
  dotSize: "Dot size",
  lineWeight: "Line thickness",
  lineGap: "Gap between lines",
};

export function patternFieldLabel(field: CanvasFramePatternField, frameType: CanvasFrameType) {
  if (field === "gap" && frameType === "dotted") {
    return "Dot spacing";
  }

  return PATTERN_FIELD_LABEL_KEYS[field];
}

export function patternFieldSliderConfig(
  field: CanvasFramePatternField,
  frameType: CanvasFrameType,
  pattern: CanvasFramePattern,
): { max: number; min: number; value: number; valueLabel: string } {
  if (field === "gap" && frameType === "dotted") {
    const value = canvasFrameDottedGapSliderValue(pattern);

    return {
      min: DOTTED_GAP_SLIDER.min,
      max: DOTTED_GAP_SLIDER.max,
      value,
      valueLabel: `${value}%`,
    };
  }

  const limits = CANVAS_FRAME_PATTERN_FIELD_LIMITS[field];
  const value = pattern[field];
  const min = field === "gap" ? 10 : limits.min;

  return {
    min,
    max: limits.max,
    value,
    valueLabel: `${value}%`,
  };
}
