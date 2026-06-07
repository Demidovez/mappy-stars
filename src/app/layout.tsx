import { Inter } from "next/font/google";
import { cookies } from "next/headers";

import { AuthProvider } from "@/entities/user";
import {
  LOCALE_PREFERENCE_KEY,
  parseLocalePreferenceValue,
} from "@/shared/lib/i18n/locale-preference";
import { cn } from "@/shared/lib/utils";
import { Providers } from "@/shared/ui";

import type { Locale } from "@/shared/lib/i18n/dictionaries";
import type { Metadata } from "next";

import "./globals.css";
import "react-beautiful-color/dist/react-beautiful-color.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Mappy Stars",
  description:
    "Поддержка психологического благополучия: специалисты, терапия и материалы.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();

  const fromCookie = parseLocalePreferenceValue(
    cookieStore.get(LOCALE_PREFERENCE_KEY)?.value,
  );

  const cookiePresent = fromCookie !== null;
  const initialLocale: Locale = fromCookie ?? "en";

  return (
    <html
      lang={initialLocale}
      suppressHydrationWarning
      className={cn("font-sans", inter.variable)}
    >
      <body>
        <AuthProvider>
          <Providers
            cookiePresent={cookiePresent}
            initialLocale={initialLocale}
          >
            {children}
          </Providers>
        </AuthProvider>
      </body>
    </html>
  );
}
