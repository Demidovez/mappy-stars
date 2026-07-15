"use client";

import { useCallback } from "react";

import { cn } from "@/shared/lib/utils";
import { DROPDOWN_ITEM_HIGHLIGHT_CLASS, DROPDOWN_ITEM_SELECTED_CLASS } from "@/shared/ui/dropdown-item-interaction";

import { FontFamilyPreviewLabel } from "./FontFamilyPreviewLabel";

type FontFamilyOptionProps = {
  family: string;
  isSelected: boolean;
  onPreloadFamily: (family: string) => void;
  onSelect: (family: string) => void;
};

export const FontFamilyOption = ({ family, isSelected, onPreloadFamily, onSelect }: FontFamilyOptionProps) => {
  const handleSelect = useCallback(() => {
    onSelect(family);
  }, [family, onSelect]);

  const handlePointerDown = useCallback(() => {
    onPreloadFamily(family);
  }, [family, onPreloadFamily]);

  return (
    <button
      aria-label={family}
      aria-pressed={isSelected}
      className={cn(
        "flex h-9 w-full items-center rounded-lg px-2 text-left text-sm text-foreground transition-colors duration-150 ease-out",
        isSelected ? DROPDOWN_ITEM_SELECTED_CLASS : DROPDOWN_ITEM_HIGHLIGHT_CLASS,
      )}
      onClick={handleSelect}
      onPointerDown={handlePointerDown}
      type="button"
    >
      <FontFamilyPreviewLabel family={family} />
    </button>
  );
};
