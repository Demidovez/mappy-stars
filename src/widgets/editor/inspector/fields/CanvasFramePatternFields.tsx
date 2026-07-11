import { useCallback } from "react";

import {
  CANVAS_FRAME_PATTERN_FIELD_LIMITS,
  CANVAS_FRAME_PATTERN_FIELDS_BY_TYPE,
  canvasFrameDottedGapSliderValue,
  type CanvasFramePattern,
  type CanvasFramePatternField,
  type CanvasFrameType,
  DOTTED_GAP_SLIDER,
} from "@/shared/lib/canvas-frame-type";
import { SliderField } from "@/shared/ui";

const PATTERN_FIELD_LABEL_KEYS: Record<CanvasFramePatternField, string> = {
  dashLength: "Dash length",
  gap: "Gap between dashes",
  dotSize: "Dot size",
  lineWeight: "Line thickness",
  lineGap: "Gap between lines",
};

type CanvasFramePatternFieldsProps = {
  frameType: CanvasFrameType;
  pattern: CanvasFramePattern;
  onPatternChange: (patch: Partial<CanvasFramePattern>) => void;
  onBlur?: () => void;
};

type CanvasFramePatternSliderProps = {
  label: string;
  max: number;
  min: number;
  value: number;
  valueLabel: string;
  onChange: (value: number) => void;
  onBlur?: () => void;
};

const CanvasFramePatternSlider = ({
  label,
  max,
  min,
  onBlur,
  onChange,
  value,
  valueLabel,
}: CanvasFramePatternSliderProps) => {
  const handleValueChange = useCallback(
    (next: number[]) => {
      onChange(next[0] ?? value);
    },
    [onChange, value],
  );

  const handlePointerUp = useCallback(() => {
    onBlur?.();
  }, [onBlur]);

  return (
    <SliderField
      aria-label={label}
      label={label}
      max={max}
      min={min}
      onPointerUp={handlePointerUp}
      onValueChange={handleValueChange}
      step={1}
      value={[value]}
      valueLabel={valueLabel}
    />
  );
};

function patternFieldLabel(field: CanvasFramePatternField, frameType: CanvasFrameType) {
  if (field === "gap" && frameType === "dotted") {
    return "Dot spacing";
  }

  return PATTERN_FIELD_LABEL_KEYS[field];
}

function patternFieldSliderConfig(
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

type CanvasFramePatternFieldRowProps = {
  field: CanvasFramePatternField;
  frameType: CanvasFrameType;
  pattern: CanvasFramePattern;
  onPatternChange: (patch: Partial<CanvasFramePattern>) => void;
  onBlur?: () => void;
};

const CanvasFramePatternFieldRow = ({
  field,
  frameType,
  onBlur,
  onPatternChange,
  pattern,
}: CanvasFramePatternFieldRowProps) => {
  const sliderConfig = patternFieldSliderConfig(field, frameType, pattern);

  const handleChange = useCallback(
    (value: number) => {
      if (field === "gap" && frameType === "dotted") {
        onPatternChange({ gap: value, gapOffset: true });

        return;
      }

      onPatternChange({ [field]: value });
    },
    [field, frameType, onPatternChange],
  );

  return (
    <CanvasFramePatternSlider
      label={patternFieldLabel(field, frameType)}
      max={sliderConfig.max}
      min={sliderConfig.min}
      onBlur={onBlur}
      onChange={handleChange}
      value={sliderConfig.value}
      valueLabel={sliderConfig.valueLabel}
    />
  );
};

export const CanvasFramePatternFields = ({
  frameType,
  onBlur,
  onPatternChange,
  pattern,
}: CanvasFramePatternFieldsProps) => {
  const fields = CANVAS_FRAME_PATTERN_FIELDS_BY_TYPE[frameType];

  if (fields.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      {fields.map((field) => (
        <CanvasFramePatternFieldRow
          field={field}
          frameType={frameType}
          key={field}
          onBlur={onBlur}
          onPatternChange={onPatternChange}
          pattern={pattern}
        />
      ))}
    </div>
  );
};
