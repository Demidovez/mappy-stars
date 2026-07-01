"use client";

import { Check } from "lucide-react";
import { useCallback } from "react";

import { type Locale, LOCALE_NATIVE_NAMES } from "../lib/i18n";
import { cn } from "../lib/utils";

import { DROPDOWN_ITEM_SELECTED_CLASS } from "./dropdown-item-interaction";
import { DropdownMenuItem } from "./shadcn/dropdown-menu";

interface LocaleMenuItemProps {
  code: Locale;
  currentLocale: Locale;
  onLocaleChange: (locale: Locale) => void;
}

export const LocaleMenuItem = ({ code, currentLocale, onLocaleChange }: LocaleMenuItemProps) => {
  const handleSelect = useCallback(() => {
    onLocaleChange(code);
  }, [code, onLocaleChange]);

  return (
    <DropdownMenuItem
      className={cn("justify-between gap-2", code === currentLocale ? DROPDOWN_ITEM_SELECTED_CLASS : undefined)}
      onSelect={handleSelect}
    >
      <span>{LOCALE_NATIVE_NAMES[code]}</span>
      {code === currentLocale ? (
        <Check aria-hidden className="h-4 w-4 shrink-0" />
      ) : (
        <span aria-hidden className="inline-block w-4 shrink-0" />
      )}
    </DropdownMenuItem>
  );
};
