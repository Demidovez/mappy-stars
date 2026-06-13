import { cookies } from "next/headers";

import { en } from "@/shared/lib/i18n/dictionaries/en";
import { ru } from "@/shared/lib/i18n/dictionaries/ru";
import { LOCALE_PREFERENCE_KEY, parseLocalePreferenceValue } from "@/shared/lib/i18n/locale-preference";
import { buildNoIndexMetadata, resolveRequestLocale } from "@/shared/lib/site-metadata";

import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale = resolveRequestLocale(cookieStore.get(LOCALE_PREFERENCE_KEY)?.value, parseLocalePreferenceValue);
  const dictionary = locale === "ru" ? ru : en;

  return buildNoIndexMetadata(locale, dictionary.auth, dictionary.authHint, "/auth");
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
