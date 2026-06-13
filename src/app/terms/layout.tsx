import { cookies } from "next/headers";

import { LOCALE_PREFERENCE_KEY, parseLocalePreferenceValue } from "@/shared/lib/i18n/locale-preference";
import { buildTermsMetadata, resolveRequestLocale } from "@/shared/lib/site-metadata";

import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale = resolveRequestLocale(cookieStore.get(LOCALE_PREFERENCE_KEY)?.value, parseLocalePreferenceValue);

  return buildTermsMetadata(locale);
}

export default async function TermsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
