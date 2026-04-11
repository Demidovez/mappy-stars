"use client";

import { Button } from "./kit/button";

import type { Locale } from "../lib/i18n";

interface LocaleSwitcherProps {
  currentLocale: Locale;
  onLocaleChange: (locale: Locale) => void;
}

export function LocaleSwitcher({
  currentLocale,
  onLocaleChange,
}: LocaleSwitcherProps) {
  return (
    <div className="flex items-center gap-2">
      <Button
        size="sm"
        variant={currentLocale === "en" ? "default" : "outline"}
        onClick={() => onLocaleChange("en")}
      >
        EN
      </Button>
      <Button
        size="sm"
        variant={currentLocale === "ru" ? "default" : "outline"}
        onClick={() => onLocaleChange("ru")}
      >
        RU
      </Button>
    </div>
  );
}
