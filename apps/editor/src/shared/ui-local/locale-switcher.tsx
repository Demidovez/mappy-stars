import { Button } from "@mappy-stars/ui";

import { useLocale } from "../lib/i18n";

export function LocaleSwitcher() {
  const { locale, setLocale } = useLocale();

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => setLocale(locale === "en" ? "ru" : "en")}
    >
      {locale === "en" ? "RU" : "EN"}
    </Button>
  );
}
