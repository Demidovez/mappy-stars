import { cookies, headers } from "next/headers";

import { LOCALE_PREFERENCE_KEY, resolveMetadataLocale } from "@/shared/lib/i18n/locale-preference";

import { buildOgImageContent, type OgImageContent } from "./og-image-content";

export async function getOgImageContent(): Promise<OgImageContent> {
  const cookieStore = await cookies();
  const headerStore = await headers();

  const locale = resolveMetadataLocale({
    cookieValue: cookieStore.get(LOCALE_PREFERENCE_KEY)?.value,
    acceptLanguage: headerStore.get("accept-language"),
  });

  return buildOgImageContent(locale);
}
