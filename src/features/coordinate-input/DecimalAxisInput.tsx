"use client";

import { useCallback, useState } from "react";

import {
  clampAxisValue,
  type CoordinateAxis,
  formatDecimalCoordinateInput,
  parseDecimalCoordinateInput,
} from "@/shared/lib/coordinate-input-format";
import { Input } from "@/shared/ui";

type DecimalAxisInputProps = {
  axis: CoordinateAxis;
  mixed: boolean;
  value: null | number;
  onChange: (value: number) => void;
  onBlur?: () => void;
};

export const DecimalAxisInput = ({ axis, mixed, onBlur, onChange, value }: DecimalAxisInputProps) => {
  const formattedValue = value === null ? "" : formatDecimalCoordinateInput(value);
  const [text, setText] = useState(formattedValue);
  const [isFocused, setIsFocused] = useState(false);
  const displayText = isFocused ? text : formattedValue;

  const commitValue = useCallback(
    (raw: string) => {
      const trimmed = raw.trim();

      if (!trimmed) {
        setText(formattedValue);

        return;
      }

      const parsed = parseDecimalCoordinateInput(trimmed);

      if (parsed === null) {
        setText(formattedValue);

        return;
      }

      const clamped = clampAxisValue(parsed, axis);

      if (clamped === null) {
        setText(formattedValue);

        return;
      }

      onChange(clamped);
      setText(formatDecimalCoordinateInput(clamped));
    },
    [axis, formattedValue, onChange],
  );

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    commitValue(text);
    onBlur?.();
  }, [commitValue, onBlur, text]);

  const handleChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setText(event.target.value);
  }, []);

  const handleFocus = useCallback(() => {
    setText(formattedValue);
    setIsFocused(true);
  }, [formattedValue]);

  return (
    <Input
      autoComplete="off"
      inputMode="decimal"
      onBlur={handleBlur}
      onChange={handleChange}
      onFocus={handleFocus}
      placeholder={mixed ? "Various" : axis === "lat" ? "55.7558" : "37.6173"}
      spellCheck={false}
      type="text"
      value={displayText}
    />
  );
};
