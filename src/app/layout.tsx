import { Inter } from "next/font/google";
import { cookies } from "next/headers";

import { AuthProvider } from "@/entities/user";
import { LOCALE_PREFERENCE_KEY, parseLocalePreferenceValue } from "@/shared/lib/i18n/locale-preference";
import { buildRootMetadata, resolveRequestLocale } from "@/shared/lib/site-metadata";
import { cn } from "@/shared/lib/utils";
import { JsonLd, Providers, UmamiAnalytics } from "@/shared/ui";

import type { Locale } from "@/shared/lib/i18n/dictionaries";
import type { Metadata, Viewport } from "next";

import "./globals.css";
import "react-beautiful-color/dist/react-beautiful-color.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-sans",
});

export const viewport: Viewport = {
  themeColor: "#00373e",
};

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale = resolveRequestLocale(cookieStore.get(LOCALE_PREFERENCE_KEY)?.value, parseLocalePreferenceValue);

  return buildRootMetadata(locale);
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const fromCookie = parseLocalePreferenceValue(cookieStore.get(LOCALE_PREFERENCE_KEY)?.value);
  const cookiePresent = fromCookie !== null;
  const initialLocale: Locale = fromCookie ?? "en";

  return (
    <html className={cn("font-sans", inter.variable)} lang={initialLocale} suppressHydrationWarning>
      <body>
        <JsonLd locale={initialLocale} />
        <AuthProvider>
          <UmamiAnalytics />
          <Providers cookiePresent={cookiePresent} initialLocale={initialLocale}>
            {children}
          </Providers>
        </AuthProvider>
      </body>
    </html>
  );
}
