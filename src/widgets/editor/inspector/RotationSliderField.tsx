"use client";

import { useCallback } from "react";

import { SliderField } from "@/shared/ui";

const ROTATION_MIN = 0;
const ROTATION_MAX = 180;

type RotationSliderFieldProps = {
  value: number;
  mixed?: boolean;
  onChange: (rotation: number) => void;
};

function clampRotationDegrees(rotation: number): number {
  return Math.min(ROTATION_MAX, Math.max(ROTATION_MIN, Math.round(rotation)));
}

export const RotationSliderField = ({ mixed = false, onChange, value }: RotationSliderFieldProps) => {
  const clampedValue = clampRotationDegrees(value);

  const handleValueChange = useCallback(
    (next: number[]) => {
      onChange(next[0] ?? clampedValue);
    },
    [clampedValue, onChange],
  );

  return (
    <SliderField
      aria-label="Rotation"
      label="Rotation"
      max={ROTATION_MAX}
      min={ROTATION_MIN}
      onValueChange={handleValueChange}
      step={1}
      value={[clampedValue]}
      valueLabel={mixed ? "Various" : String(clampedValue)}
    />
  );
};
