"use client";

import { useMemo, useState, type ReactNode } from "react";

import { LocaleContext, type LocaleContextValue } from "./locale-context-value";
import { dictionaries, type Locale } from "./locale-types";

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    if (typeof window === "undefined") return "ru";
    const savedLocale = window.localStorage.getItem("mappy-stars-locale");
    return savedLocale === "en" || savedLocale === "ru" ? savedLocale : "ru";
  });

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
