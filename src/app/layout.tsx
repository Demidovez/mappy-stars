import { Inter } from "next/font/google";

import { AuthProvider } from "@/entities/user";
import { cn } from "@/shared/lib/utils";
import { Providers } from "@/shared/ui";

import type { Metadata } from "next";

import "./globals.css";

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

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ru"
      suppressHydrationWarning
      className={cn("font-sans", inter.variable)}
    >
      <body>
        <AuthProvider>
          <Providers>{children}</Providers>
        </AuthProvider>
      </body>
    </html>
  );
}
