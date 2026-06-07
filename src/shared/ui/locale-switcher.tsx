"use client";

import { Check, Languages } from "lucide-react";
import { useCallback } from "react";

import { type Locale, LOCALE_NATIVE_NAMES, SUPPORTED_LOCALES } from "../lib/i18n";

import { Button } from "./shadcn/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./shadcn/dropdown-menu";

interface LocaleMenuItemProps {
  code: Locale;
  currentLocale: Locale;
  onLocaleChange: (locale: Locale) => void;
}

const LocaleMenuItem = ({ code, currentLocale, onLocaleChange }: LocaleMenuItemProps) => {
  const handleSelect = useCallback(() => {
    onLocaleChange(code);
  }, [code, onLocaleChange]);

  return (
    <DropdownMenuItem className="justify-between gap-2" onSelect={handleSelect}>
      <span>{LOCALE_NATIVE_NAMES[code]}</span>
      {code === currentLocale ? (
        <Check aria-hidden className="h-4 w-4 shrink-0" />
      ) : (
        <span aria-hidden className="inline-block w-4 shrink-0" />
      )}
    </DropdownMenuItem>
  );
};

interface LocaleSwitcherProps {
  currentLocale: Locale;
  /** Accessible name for the icon trigger (pass translated string). */
  triggerAriaLabel: string;
  menuAlign?: "center" | "end" | "start";
  menuSide?: "bottom" | "left" | "right" | "top";
  onLocaleChange: (locale: Locale) => void;
}

export const LocaleSwitcher = ({
  currentLocale,
  onLocaleChange,
  triggerAriaLabel,
  menuSide = "bottom",
  menuAlign = "end",
}: LocaleSwitcherProps) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={triggerAriaLabel}
          className="size-8 shrink-0 p-0"
          size="icon"
          type="button"
          variant="outline"
        >
          <Languages aria-hidden className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={menuAlign} className="min-w-36" side={menuSide}>
        {SUPPORTED_LOCALES.map((code) => (
          <LocaleMenuItem code={code} currentLocale={currentLocale} key={code} onLocaleChange={onLocaleChange} />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
