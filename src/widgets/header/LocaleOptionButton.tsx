"use client";

import { useCallback } from "react";

import { type Locale, LOCALE_NATIVE_NAMES } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";

import {
  APP_DROPDOWN_ITEM_CLASS,
  APP_DROPDOWN_ITEM_INTERACTION_CLASS,
  APP_DROPDOWN_ITEM_SELECTED_CLASS,
} from "./app-dropdown-styles";
import {
  MARKETING_DROPDOWN_ITEM_CLASS,
  MARKETING_DROPDOWN_ITEM_INTERACTION_CLASS,
  MARKETING_DROPDOWN_ITEM_SELECTED_CLASS,
} from "./marketing-dropdown-styles";

export type LocaleDropdownVariant = "app" | "marketing";

type LocaleOptionButtonProps = {
  code: Locale;
  isSelected: boolean;
  dropdownVariant?: LocaleDropdownVariant;
  onClose: () => void;
  onSelect: (code: Locale) => void;
};

export const LocaleOptionButton = ({
  code,
  dropdownVariant = "marketing",
  isSelected,
  onSelect,
  onClose,
}: LocaleOptionButtonProps) => {
  const handleClick = useCallback(() => {
    trackUmamiEvent("locale_change", { locale: code });
    onSelect(code);
    onClose();
  }, [code, onSelect, onClose]);

  const itemClass = dropdownVariant === "app" ? APP_DROPDOWN_ITEM_CLASS : MARKETING_DROPDOWN_ITEM_CLASS;

  const interactionClass =
    dropdownVariant === "app" ? APP_DROPDOWN_ITEM_INTERACTION_CLASS : MARKETING_DROPDOWN_ITEM_INTERACTION_CLASS;

  const selectedClass =
    dropdownVariant === "app" ? APP_DROPDOWN_ITEM_SELECTED_CLASS : MARKETING_DROPDOWN_ITEM_SELECTED_CLASS;

  return (
    <button
      aria-selected={isSelected}
      className={cn(itemClass, "flex w-full cursor-pointer", isSelected ? selectedClass : interactionClass)}
      onClick={handleClick}
      role="option"
      type="button"
    >
      {LOCALE_NATIVE_NAMES[code]}
    </button>
  );
};
