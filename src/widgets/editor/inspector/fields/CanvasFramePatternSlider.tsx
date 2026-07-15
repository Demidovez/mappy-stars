import { useCallback } from "react";

import { SliderField } from "@/shared/ui";

type CanvasFramePatternSliderProps = {
  label: string;
  max: number;
  min: number;
  value: number;
  valueLabel: string;
  onChange: (value: number) => void;
  onBlur?: () => void;
};

export const CanvasFramePatternSlider = ({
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
