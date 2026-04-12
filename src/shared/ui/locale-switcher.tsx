"use client";

import { Check, ChevronDown } from "lucide-react";

import {
  LOCALE_NATIVE_NAMES,
  SUPPORTED_LOCALES,
  type Locale,
} from "../lib/i18n";

import { Button } from "./shadcn/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./shadcn/dropdown-menu";

interface LocaleSwitcherProps {
  currentLocale: Locale;
  onLocaleChange: (locale: Locale) => void;
}

export function LocaleSwitcher({
  currentLocale,
  onLocaleChange,
}: LocaleSwitcherProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-w-30 justify-between gap-2 font-normal"
        >
          <span className="truncate">{LOCALE_NATIVE_NAMES[currentLocale]}</span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-60" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-30">
        {SUPPORTED_LOCALES.map((code) => (
          <DropdownMenuItem
            key={code}
            className="justify-between gap-2"
            onSelect={() => onLocaleChange(code)}
          >
            <span>{LOCALE_NATIVE_NAMES[code]}</span>
            {code === currentLocale ? (
              <Check className="h-4 w-4 shrink-0" aria-hidden />
            ) : (
              <span className="inline-block w-4 shrink-0" aria-hidden />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
