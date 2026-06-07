"use client";

import { Check, Languages } from "lucide-react";
import { useCallback } from "react";

import { LOCALE_NATIVE_NAMES, SUPPORTED_LOCALES, type Locale } from "../lib/i18n";

import { Button } from "./shadcn/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./shadcn/dropdown-menu";

interface LocaleMenuItemProps {
  code: Locale;
  currentLocale: Locale;
  onLocaleChange: (locale: Locale) => void;
}

function LocaleMenuItem({ code, currentLocale, onLocaleChange }: LocaleMenuItemProps) {
  const handleSelect = useCallback(() => {
    onLocaleChange(code);
  }, [code, onLocaleChange]);

  return (
    <DropdownMenuItem className="justify-between gap-2" onSelect={handleSelect}>
      <span>{LOCALE_NATIVE_NAMES[code]}</span>
      {code === currentLocale ? (
        <Check className="h-4 w-4 shrink-0" aria-hidden />
      ) : (
        <span className="inline-block w-4 shrink-0" aria-hidden />
      )}
    </DropdownMenuItem>
  );
}

interface LocaleSwitcherProps {
  currentLocale: Locale;
  onLocaleChange: (locale: Locale) => void;
  /** Accessible name for the icon trigger (pass translated string). */
  triggerAriaLabel: string;
  menuSide?: "top" | "right" | "bottom" | "left";
  menuAlign?: "start" | "center" | "end";
}

export function LocaleSwitcher({
  currentLocale,
  onLocaleChange,
  triggerAriaLabel,
  menuSide = "bottom",
  menuAlign = "end",
}: LocaleSwitcherProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 shrink-0 p-0"
          aria-label={triggerAriaLabel}
        >
          <Languages className="size-3.5" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side={menuSide} align={menuAlign} className="min-w-36">
        {SUPPORTED_LOCALES.map((code) => (
          <LocaleMenuItem key={code} code={code} currentLocale={currentLocale} onLocaleChange={onLocaleChange} />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
