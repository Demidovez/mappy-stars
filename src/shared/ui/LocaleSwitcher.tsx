"use client";

import { Languages } from "lucide-react";

import { type Locale, SUPPORTED_LOCALES } from "../lib/i18n";

import { LocaleMenuItem } from "./LocaleMenuItem";
import { Button } from "./shadcn/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "./shadcn/dropdown-menu";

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
