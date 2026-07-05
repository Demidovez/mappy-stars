"use client";

import { useCallback } from "react";

import { FONT_WEIGHT_OPTIONS, normalizeTextFontWeight } from "@/shared/lib/font-weight";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";

type FontWeightSelectProps = {
  value: null | number | undefined;
  mixedPlaceholder?: string;
  onChange: (fontWeight: number) => void;
};

export const FontWeightSelect = ({ value, mixedPlaceholder, onChange }: FontWeightSelectProps) => {
  const handleValueChange = useCallback(
    (next: string) => {
      const parsed = Number.parseInt(next, 10);

      if (Number.isFinite(parsed)) {
        onChange(parsed);
      }
    },
    [onChange],
  );

  const resolved = value === null || value === undefined ? null : normalizeTextFontWeight(value);

  return (
    <Select onValueChange={handleValueChange} value={resolved === null ? undefined : String(resolved)}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={mixedPlaceholder ?? "Select weight"} />
      </SelectTrigger>

      <SelectContent>
        {FONT_WEIGHT_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={String(option.value)}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
