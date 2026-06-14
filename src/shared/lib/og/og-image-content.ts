import { cookies } from "next/headers";

import { dictionaries, type Locale, type TranslationKey } from "@/shared/lib/i18n/dictionaries";
import { LOCALE_PREFERENCE_KEY, parseLocalePreferenceValue } from "@/shared/lib/i18n/locale-preference";
import { resolveRequestLocale } from "@/shared/lib/site-metadata";

export type OgImageContent = {
  alt: string;
  bodyAfter: string;
  bodyBefore: string;
  bodyEmphasis: string;
  cta: string;
  eyebrow: string;
  title: string;
};

function dictionaryText(locale: Locale, key: TranslationKey): string {
  const text = dictionaries[locale][key] ?? dictionaries.en[key];

  if (text === undefined) {
    return key;
  }

  return text;
}

export function buildOgImageContent(locale: Locale): OgImageContent {
  return {
    alt: dictionaryText(locale, "homeAboutIllustrationAlt"),
    bodyAfter: dictionaryText(locale, "homeAboutBodyAfter"),
    bodyBefore: dictionaryText(locale, "homeAboutBodyBefore"),
    bodyEmphasis: dictionaryText(locale, "homeAboutBodyEmphasis"),
    cta: dictionaryText(locale, "homeAboutCta"),
    eyebrow: dictionaryText(locale, "homeAboutEyebrow"),
    title: dictionaryText(locale, "homeAboutTitle"),
  };
}

export async function getOgImageContent(): Promise<OgImageContent> {
  const cookieStore = await cookies();
  const locale = resolveRequestLocale(cookieStore.get(LOCALE_PREFERENCE_KEY)?.value, parseLocalePreferenceValue);

  return buildOgImageContent(locale);
}
