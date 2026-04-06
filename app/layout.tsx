import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Providers } from "@/components/shared/provider";

import "./globals.css";

export const metadata: Metadata = {
  title: "Mappy-Stars",
  description: "Star map poster builder with a Figma-like editor",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
