import { en } from "./en";
import { ru } from "./ru";

import type { Locale } from "./locale";

export * from "./locale";
export * from "./legal-sections";
export type { TranslationKey } from "./en";

export const dictionaries: Record<Locale, Record<string, string>> = { en, ru };
