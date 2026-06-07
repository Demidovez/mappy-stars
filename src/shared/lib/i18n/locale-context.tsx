"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { dictionaries, type Locale } from "./dictionaries";
import { LocaleContext, type LocaleContextValue } from "./locale-context-value";
import {
  LOCALE_PREFERENCE_KEY,
  parseLocalePreferenceValue,
  writeLocalePreferenceCookie,
} from "./locale-preference";
import { privacyLegal } from "./privacy-legal";
import { termsLegal } from "./terms-legal";
import { wellnessLanding } from "./wellness-landing";

export function LocaleProvider({
  children,
  cookiePresent,
  initialLocale,
}: {
  children: ReactNode;
  /** True when the locale cookie was set on this request (SSR source of truth). */
  cookiePresent: boolean;
  initialLocale: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useLayoutEffect(() => {
    const fromStorage = parseLocalePreferenceValue(
      window.localStorage.getItem(LOCALE_PREFERENCE_KEY) ?? undefined,
    );

    if (cookiePresent) {
      if (fromStorage !== initialLocale) {
        window.localStorage.setItem(LOCALE_PREFERENCE_KEY, initialLocale);
      }

      writeLocalePreferenceCookie(initialLocale);

      return;
    }

    if (fromStorage) {
      writeLocalePreferenceCookie(fromStorage);

      if (fromStorage !== initialLocale) {
        queueMicrotask(() => {
          setLocaleState(fromStorage);
        });
      }

      return;
    }

    window.localStorage.setItem(LOCALE_PREFERENCE_KEY, initialLocale);
    writeLocalePreferenceCookie(initialLocale);
  }, [cookiePresent, initialLocale]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale: (nextLocale) => {
        if (typeof window !== "undefined") {
          window.localStorage.setItem(LOCALE_PREFERENCE_KEY, nextLocale);
          writeLocalePreferenceCookie(nextLocale);
        }

        setLocaleState(nextLocale);
      },
      t: (key) =>
        dictionaries[locale][key] ??
        wellnessLanding[locale][key] ??
        termsLegal[locale][key] ??
        privacyLegal[locale][key] ??
        key,
    }),
    [locale],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}
