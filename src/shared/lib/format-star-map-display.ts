import type { Locale } from "@/shared/lib/i18n";

export function formatStarMapDisplayDate(date: string, locale: Locale): string {
  const parsed = new Date(`${date}T12:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat(locale === "ru" ? "ru-RU" : "en-US", { dateStyle: "long" }).format(parsed);
}
