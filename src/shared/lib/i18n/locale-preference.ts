import type { Locale } from "./dictionaries";

/** Same key for `localStorage` and the locale cookie. */
export const LOCALE_PREFERENCE_KEY = "mappy-stars-locale";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function parseLocalePreferenceValue(value: string | undefined): Locale | null {
  if (value === "en" || value === "ru") {
    return value;
  }

  return null;
}

/** Persist locale for the next full page load (SSR reads the cookie). */
export function writeLocalePreferenceCookie(locale: Locale): void {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${LOCALE_PREFERENCE_KEY}=${locale}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
}
