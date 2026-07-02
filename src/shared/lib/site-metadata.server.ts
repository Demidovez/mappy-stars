import { cookies, headers } from "next/headers";

import { type Locale } from "@/shared/lib/i18n/dictionaries";
import { LOCALE_PREFERENCE_KEY, resolveMetadataLocale } from "@/shared/lib/i18n/locale-preference";

export async function resolveRequestMetadataLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const headerStore = await headers();

  return resolveMetadataLocale({
    cookieValue: cookieStore.get(LOCALE_PREFERENCE_KEY)?.value,
    acceptLanguage: headerStore.get("accept-language"),
  });
}
