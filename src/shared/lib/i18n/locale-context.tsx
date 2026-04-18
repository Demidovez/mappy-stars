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
import { wellnessLanding } from "./wellness-landing";

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ru");

  useLayoutEffect(() => {
    const savedLocale = window.localStorage.getItem("mappy-stars-locale");
    if (savedLocale === "en" || savedLocale === "ru") {
      queueMicrotask(() => {
        setLocaleState(savedLocale);
      });
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale: (nextLocale) => {
        if (typeof window !== "undefined") {
          window.localStorage.setItem("mappy-stars-locale", nextLocale);
        }
        setLocaleState(nextLocale);
      },
      t: (key) =>
        dictionaries[locale][key] ?? wellnessLanding[locale][key] ?? key,
    }),
    [locale],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}
