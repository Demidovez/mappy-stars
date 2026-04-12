import { AuthProvider } from "@/entities/user";
import { Providers } from "@/shared/ui";
import { themeInitScript } from "@/shared/ui/theme-init";

import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="en" suppressHydrationWarning>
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
