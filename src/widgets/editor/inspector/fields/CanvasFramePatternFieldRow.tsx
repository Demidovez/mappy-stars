import { useCallback } from "react";

import {
  type CanvasFramePattern,
  type CanvasFramePatternField,
  type CanvasFrameType,
} from "@/shared/lib/canvas-frame-type";

import { patternFieldLabel, patternFieldSliderConfig } from "./canvas-frame-pattern-field-utils";
import { CanvasFramePatternSlider } from "./CanvasFramePatternSlider";

type CanvasFramePatternFieldRowProps = {
  field: CanvasFramePatternField;
  frameType: CanvasFrameType;
  pattern: CanvasFramePattern;
  onPatternChange: (patch: Partial<CanvasFramePattern>) => void;
  onBlur?: () => void;
};

export const CanvasFramePatternFieldRow = ({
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
