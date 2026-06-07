import { type Locale } from "./i18n/dictionaries";

/**
 * Picks bullet lines for the active UI locale, then English, then any first non-empty list.
 */
export function localizedChangelogLines(
  byLocale: Record<string, string[]> | undefined,
  locale: Locale,
): string[] {
  if (!byLocale || typeof byLocale !== "object") {
    return [];
  }

  const fromLocale = byLocale[locale];

  if (Array.isArray(fromLocale) && fromLocale.length > 0) {
    return fromLocale;
  }

  const fromEn = byLocale.en;

  if (Array.isArray(fromEn) && fromEn.length > 0) {
    return fromEn;
  }

  for (const value of Object.values(byLocale)) {
    if (Array.isArray(value) && value.length > 0) {
      return value;
    }
  }

  return [];
}
