import type { Metadata } from "next";
import { Providers } from "@/shared/ui";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mappy Stars",
  description: "Turn a meaningful date into a poster written in the stars",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
