import { LOCALE_PREFERENCE_KEY, parseLocalePreferenceValue } from "@/shared/lib/i18n/locale-preference";

import type { Locale } from "@/shared/lib/i18n/dictionaries";

const LOCALE_COOKIE_PATTERN = new RegExp(`(?:^|;\\s*)${LOCALE_PREFERENCE_KEY}=([^;]+)`);

/** Read UI locale from the request cookie (set by LocaleProvider). */
export function getRequestLocale(req: Request): Locale {
  const cookieHeader = req.headers.get("cookie") ?? "";
  const match = cookieHeader.match(LOCALE_COOKIE_PATTERN);
  const fromCookie = parseLocalePreferenceValue(match?.[1]);

  if (fromCookie) {
    return fromCookie;
  }

  const acceptLanguage = req.headers.get("accept-language") ?? "";

  if (acceptLanguage.toLowerCase().includes("ru")) {
    return "ru";
  }

  return "en";
}
