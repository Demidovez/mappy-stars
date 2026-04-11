"use client";

import { Button } from "@/shared/ui/shadcn/ui/button";
import { useLocale } from "@/shared/lib/i18n";

export function LocaleSwitcher() {
  const { locale, setLocale } = useLocale();

  return (
    <div className="flex items-center gap-2">
      <Button
        size="sm"
        variant={locale === "en" ? "default" : "outline"}
        onClick={() => setLocale("en")}
      >
        EN
      </Button>
      <Button
        size="sm"
        variant={locale === "ru" ? "default" : "outline"}
        onClick={() => setLocale("ru")}
      >
        RU
      </Button>
    </div>
  );
}
