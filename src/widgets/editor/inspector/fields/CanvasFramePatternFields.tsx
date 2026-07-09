import { useCallback } from "react";

import {
  CANVAS_FRAME_PATTERN_FIELD_LIMITS,
  CANVAS_FRAME_PATTERN_FIELDS_BY_TYPE,
  type CanvasFramePattern,
  type CanvasFramePatternField,
  type CanvasFrameType,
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
  field: CanvasFramePatternField;
  label: string;
  value: number;
  onChange: (value: number) => void;
  onBlur?: () => void;
};

const CanvasFramePatternSlider = ({ field, label, onBlur, onChange, value }: CanvasFramePatternSliderProps) => {
  const limits = CANVAS_FRAME_PATTERN_FIELD_LIMITS[field];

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
      max={limits.max}
      min={limits.min}
      onPointerUp={handlePointerUp}
      onValueChange={handleValueChange}
      step={1}
      value={[value]}
      valueLabel={`${value}%`}
    />
  );
};

function patternFieldLabel(field: CanvasFramePatternField, frameType: CanvasFrameType) {
  if (field === "gap" && frameType === "dotted") {
    return "Dot spacing";
  }

  return PATTERN_FIELD_LABEL_KEYS[field];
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
  const handleChange = useCallback(
    (value: number) => {
      onPatternChange({ [field]: value });
    },
    [field, onPatternChange],
  );

  return (
    <CanvasFramePatternSlider
      field={field}
      label={patternFieldLabel(field, frameType)}
      onBlur={onBlur}
      onChange={handleChange}
      value={pattern[field]}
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
