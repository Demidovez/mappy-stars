import { createContext } from "react";

import { type Locale } from "./dictionaries";

export interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Record<string, number | string>) => string;
}

export const LocaleContext = createContext<LocaleContextValue | null>(null);
