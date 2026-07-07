"use client";

import { useCallback, useEffect, useId, useMemo } from "react";

import { normalizeTextFontWeight } from "@/shared/lib/font-weight";
import {
  getGoogleFontWeightOptions,
  getGoogleFontWeightOptionsForFamilies,
  snapGoogleFontWeight,
  snapGoogleFontWeightForFamilies,
} from "@/shared/lib/google-fonts/font-weights";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui";

import { useInspectorDropdownSession } from "./InspectorDropdownSessionProvider";

type FontWeightSelectProps = {
  value: null | number | undefined;
  fontFamilies?: readonly string[];
  fontFamily?: null | string;
  mixedPlaceholder?: string;
  onChange: (fontWeight: number) => void;
};

export const FontWeightSelect = ({
  fontFamily,
  fontFamilies,
  value,
  mixedPlaceholder,
  onChange,
}: FontWeightSelectProps) => {
  const dropdownId = useId();
  const { onOpenChange, open } = useInspectorDropdownSession(dropdownId);
  const resolvedFamily = fontFamily?.trim() ? fontFamily.trim() : null;

  const options = useMemo(() => {
    if (fontFamilies && fontFamilies.length > 0) {
      return getGoogleFontWeightOptionsForFamilies(fontFamilies);
    }

    if (resolvedFamily) {
      return getGoogleFontWeightOptions(resolvedFamily);
    }

    return getGoogleFontWeightOptions("");
  }, [fontFamilies, resolvedFamily]);

  const resolved = value === null || value === undefined ? null : normalizeTextFontWeight(value);

  useEffect(() => {
    if (resolved === null) {
      return;
    }

    const snapFamily = resolvedFamily ?? fontFamilies?.find((family) => family.trim())?.trim();

    if (!snapFamily) {
      return;
    }

    const snapped =
      fontFamilies && fontFamilies.length > 0
        ? snapGoogleFontWeightForFamilies(fontFamilies, resolved)
        : snapGoogleFontWeight(snapFamily, resolved);

    if (snapped !== resolved) {
      onChange(snapped);
    }
  }, [fontFamilies, onChange, resolved, resolvedFamily]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      onOpenChange(nextOpen);
    },
    [onOpenChange],
  );

  const handleCloseAutoFocus = useCallback((event: Event) => {
    event.preventDefault();
  }, []);

  const handleValueChange = useCallback(
    (next: string) => {
      const parsed = Number.parseInt(next, 10);

      if (Number.isFinite(parsed)) {
        onChange(parsed);
      }
    },
    [onChange],
  );

  return (
    <Select
      onOpenChange={handleOpenChange}
      onValueChange={handleValueChange}
      open={open}
      value={resolved === null ? undefined : String(resolved)}
    >
      <SelectTrigger className="w-full min-w-0 overflow-hidden *:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:flex-1 *:data-[slot=select-value]:truncate">
        <SelectValue placeholder={mixedPlaceholder ?? "Select weight"} />
      </SelectTrigger>

      <SelectContent onCloseAutoFocus={handleCloseAutoFocus}>
        {options.map((option) => (
          <SelectItem key={option.value} value={String(option.value)}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
