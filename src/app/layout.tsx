import { Inter } from "next/font/google";

import { AuthProvider } from "@/entities/user";
import { cn } from "@/shared/lib/utils";
import { Providers } from "@/shared/ui";
import { themeInitScript } from "@/shared/ui/theme-init";

import type { Metadata } from "next";

import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Mappy Stars",
  description: "Turn a meaningful date into a poster written in the stars",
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
      lang="en"
      suppressHydrationWarning
      className={cn("font-sans", inter.variable)}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <AuthProvider>
          <Providers>{children}</Providers>
        </AuthProvider>
      </body>
    </html>
  );
}
