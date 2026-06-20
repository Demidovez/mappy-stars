"use client";

import { useCallback } from "react";

import { type Locale, LOCALE_NATIVE_NAMES } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";

import {
  MARKETING_DROPDOWN_ITEM_CLASS,
  MARKETING_DROPDOWN_ITEM_INTERACTION_CLASS,
  MARKETING_DROPDOWN_ITEM_SELECTED_CLASS,
} from "./marketing-dropdown-styles";

type LocaleOptionButtonProps = {
  code: Locale;
  isSelected: boolean;
  onClose: () => void;
  onSelect: (code: Locale) => void;
};

export const LocaleOptionButton = ({ code, isSelected, onSelect, onClose }: LocaleOptionButtonProps) => {
  const handleClick = useCallback(() => {
    trackUmamiEvent("locale_change", { locale: code });
    onSelect(code);
    onClose();
  }, [code, onSelect, onClose]);

  return (
    <button
      aria-selected={isSelected}
      className={cn(
        MARKETING_DROPDOWN_ITEM_CLASS,
        "flex w-full cursor-pointer",
        isSelected ? MARKETING_DROPDOWN_ITEM_SELECTED_CLASS : MARKETING_DROPDOWN_ITEM_INTERACTION_CLASS,
      )}
      onClick={handleClick}
      role="option"
      type="button"
    >
      {LOCALE_NATIVE_NAMES[code]}
    </button>
  );
};
