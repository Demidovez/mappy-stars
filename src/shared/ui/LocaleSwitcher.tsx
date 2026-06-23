"use client";

import { Languages } from "lucide-react";
import { useCallback } from "react";

import { type Locale, SUPPORTED_LOCALES } from "../lib/i18n";
import { trackUmamiEvent } from "../lib/umami";
import { cn } from "../lib/utils";

import { LocaleMenuItem } from "./LocaleMenuItem";
import { Button } from "./shadcn/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "./shadcn/dropdown-menu";

interface LocaleSwitcherProps {
  currentLocale: Locale;
  /** Accessible name for the icon trigger (pass translated string). */
  triggerAriaLabel: string;
  iconClassName?: string;
  menuAlign?: "center" | "end" | "start";
  menuSide?: "bottom" | "left" | "right" | "top";
  triggerClassName?: string;
  onLocaleChange: (locale: Locale) => void;
}

export const LocaleSwitcher = ({
  currentLocale,
  onLocaleChange,
  triggerAriaLabel,
  menuSide = "bottom",
  menuAlign = "end",
  triggerClassName,
  iconClassName = "size-3.5",
}: LocaleSwitcherProps) => {
  const handleLocaleChange = useCallback(
    (nextLocale: Locale) => {
      if (nextLocale !== currentLocale) {
        trackUmamiEvent("locale_change", { locale: nextLocale });
      }

      onLocaleChange(nextLocale);
    },
    [currentLocale, onLocaleChange],
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={triggerAriaLabel}
          className={cn("size-8 shrink-0 p-0 text-muted-foreground hover:text-foreground", triggerClassName)}
          size="icon"
          type="button"
          variant="ghost"
        >
          <Languages aria-hidden className={iconClassName} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={menuAlign} className="min-w-36" side={menuSide}>
        {SUPPORTED_LOCALES.map((code) => (
          <LocaleMenuItem code={code} currentLocale={currentLocale} key={code} onLocaleChange={handleLocaleChange} />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
