"use client";

import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";

import { LocaleContext, type LocaleContextValue } from "./locale-context-value";
import { dictionaries, type Locale } from "./locale-types";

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

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale: (nextLocale) => {
        if (typeof window !== "undefined") {
          window.localStorage.setItem("mappy-stars-locale", nextLocale);
        }
        setLocaleState(nextLocale);
      },
      t: (key) => dictionaries[locale][key] ?? key,
    }),
    [locale],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}
