"use client";

import { type ReactNode, useCallback } from "react";

import { SliderField } from "@/shared/ui";

const ROTATION_MIN = -180;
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
  const showReset = mixed || clampedValue !== 0;

  const handleValueChange = useCallback(
    (next: number[]) => {
      onChange(next[0] ?? clampedValue);
    },
    [clampedValue, onChange],
  );

  const handleReset = useCallback(() => {
    onChange(0);
  }, [onChange]);

  const label: ReactNode = (
    <span className="flex min-w-0 items-center gap-2">
      <span>Rotation</span>
      {showReset ? (
        <button
          className="cursor-pointer text-foreground/50 underline-offset-2 transition-colors hover:text-foreground/70 hover:underline"
          onClick={handleReset}
          type="button"
        >
          reset
        </button>
      ) : null}
    </span>
  );

  return (
    <SliderField
      aria-label="Rotation"
      label={label}
      max={ROTATION_MAX}
      min={ROTATION_MIN}
      onValueChange={handleValueChange}
      step={1}
      value={[clampedValue]}
      valueLabel={mixed ? "Various" : String(clampedValue)}
    />
  );
};
