export type Locale = "en" | "ru";

/** UI languages in display order; extend when adding new locales. */
export const SUPPORTED_LOCALES: readonly Locale[] = ["en", "ru"];

/** End-user label for each locale, written in that language. */
export const LOCALE_NATIVE_NAMES: Record<Locale, string> = {
  en: "English",
  ru: "Русский",
};
