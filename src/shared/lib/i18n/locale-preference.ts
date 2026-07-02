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

/** Best-effort locale from the browser `Accept-Language` header (no cookie). */
export function parseAcceptLanguageHeader(value: null | string | undefined): Locale | null {
  if (!value?.trim()) {
    return null;
  }

  const ranked = value
    .split(",")
    .map((part) => {
      const [rawLang, ...params] = part.trim().split(";");
      const qParam = params.find((param) => param.trim().startsWith("q="));
      const qValue = qParam ? Number.parseFloat(qParam.trim().slice(2)) : 1;
      const code = rawLang?.split("-")[0]?.toLowerCase() ?? "";

      return { code, q: Number.isFinite(qValue) ? qValue : 0 };
    })
    .sort((left, right) => right.q - left.q);

  for (const { code } of ranked) {
    if (code === "ru") {
      return "ru";
    }

    if (code === "en") {
      return "en";
    }
  }

  return null;
}

export function resolveMetadataLocale(input: { acceptLanguage?: null | string; cookieValue?: string }): Locale {
  const fromCookie = parseLocalePreferenceValue(input.cookieValue);

  if (fromCookie) {
    return fromCookie;
  }

  const fromAcceptLanguage = parseAcceptLanguageHeader(input.acceptLanguage);

  if (fromAcceptLanguage) {
    return fromAcceptLanguage;
  }

  return "en";
}

/** Persist locale for the next full page load (SSR reads the cookie). */
export function writeLocalePreferenceCookie(locale: Locale): void {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${LOCALE_PREFERENCE_KEY}=${locale}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
}

const LOCALE_COOKIE_PATTERN = new RegExp(`(?:^|;\\s*)${LOCALE_PREFERENCE_KEY}=([^;]+)`);

/** Read locale from document cookie / html lang (for global error boundary). */
export function getClientLocale(): Locale {
  if (typeof document === "undefined") {
    return "en";
  }

  const match = document.cookie.match(LOCALE_COOKIE_PATTERN);
  const fromCookie = parseLocalePreferenceValue(match?.[1]);

  if (fromCookie) {
    return fromCookie;
  }

  if (document.documentElement.lang === "ru") {
    return "ru";
  }

  return "en";
}
