"use client";

import { type ReactNode, useEffect, useLayoutEffect, useMemo, useState } from "react";

import { dictionaries, type Locale } from "./dictionaries";
import { LocaleContext, type LocaleContextValue } from "./locale-context-value";
import { LOCALE_PREFERENCE_KEY, parseLocalePreferenceValue, writeLocalePreferenceCookie } from "./locale-preference";
import { privacyLegal } from "./privacy-legal";
import { termsLegal } from "./terms-legal";
import { wellnessLanding } from "./wellness-landing";

function translateKey(locale: Locale, key: string): string {
  const fromDictionary = dictionaries[locale][key];

  if (fromDictionary !== undefined) {
    return fromDictionary;
  }

  const fromWellness = wellnessLanding[locale][key];

  if (fromWellness !== undefined) {
    return fromWellness;
  }

  const fromTerms = termsLegal[locale][key];

  if (fromTerms !== undefined) {
    return fromTerms;
  }

  const fromPrivacy = privacyLegal[locale][key];

  if (fromPrivacy !== undefined) {
    return fromPrivacy;
  }

  return key;
}

type LocaleProviderProps = {
  children: ReactNode;
  /** True when the locale cookie was set on this request (SSR source of truth). */
  cookiePresent: boolean;
  initialLocale: Locale;
};

export const LocaleProvider = ({ children, cookiePresent, initialLocale }: LocaleProviderProps) => {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useLayoutEffect(() => {
    const fromStorage = parseLocalePreferenceValue(window.localStorage.getItem(LOCALE_PREFERENCE_KEY) ?? undefined);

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
      t: (key) => translateKey(locale, key),
    }),
    [locale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
};
