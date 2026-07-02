import { cookies, headers } from "next/headers";

import { AuthProvider } from "@/entities/user";
import {
  LOCALE_PREFERENCE_KEY,
  parseLocalePreferenceValue,
  resolveMetadataLocale,
} from "@/shared/lib/i18n/locale-preference";
import { buildRootMetadata } from "@/shared/lib/site-metadata";
import { resolveRequestMetadataLocale } from "@/shared/lib/site-metadata.server";
import { JsonLd, Providers, UmamiAnalytics } from "@/shared/ui";
import { AuthModalProvider } from "@/widgets/auth-modal";
import { MarketingHeaderCompactBootstrap } from "@/widgets/header/MarketingHeaderCompactBootstrap";

import type { Locale } from "@/shared/lib/i18n/dictionaries";
import type { Metadata, Viewport } from "next";

import "./globals.css";
import "react-beautiful-color/dist/react-beautiful-color.css";

export const viewport: Viewport = {
  themeColor: "#00373e",
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await resolveRequestMetadataLocale();

  return buildRootMetadata(locale);
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const headerStore = await headers();
  const fromCookie = parseLocalePreferenceValue(cookieStore.get(LOCALE_PREFERENCE_KEY)?.value);
  const cookiePresent = fromCookie !== null;

  const initialLocale: Locale =
    fromCookie ??
    resolveMetadataLocale({
      acceptLanguage: headerStore.get("accept-language"),
    });

  return (
    <html className="font-sans" data-marketing-header-compact="false" lang={initialLocale} suppressHydrationWarning>
      <head>
        <MarketingHeaderCompactBootstrap />
      </head>
      <body>
        <JsonLd locale={initialLocale} />
        <AuthProvider>
          <UmamiAnalytics />
          <Providers cookiePresent={cookiePresent} initialLocale={initialLocale}>
            <AuthModalProvider>{children}</AuthModalProvider>
          </Providers>
        </AuthProvider>
      </body>
    </html>
  );
}
