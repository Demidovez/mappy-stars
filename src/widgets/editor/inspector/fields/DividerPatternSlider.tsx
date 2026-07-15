import { useCallback } from "react";

import { DIVIDER_PATTERN_FIELD_LIMITS, type DividerPatternField } from "@/shared/lib/divider-type";
import { SliderField } from "@/shared/ui";

type DividerPatternSliderProps = {
  field: DividerPatternField;
  label: string;
  value: number;
  onChange: (value: number) => void;
  onBlur?: () => void;
};

export const DividerPatternSlider = ({ field, label, onBlur, onChange, value }: DividerPatternSliderProps) => {
  const limits = DIVIDER_PATTERN_FIELD_LIMITS[field];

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
