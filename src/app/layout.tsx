import { AuthProvider } from "@/entities/user";
import { buildRootMetadata } from "@/shared/lib/site-metadata";
import { JsonLd, Providers, QueryProvider, UmamiAnalytics } from "@/shared/ui";
import { AuthModalProvider } from "@/widgets/auth-modal";
import { MarketingHeaderCompactBootstrap } from "@/widgets/header/MarketingHeaderCompactBootstrap";

import type { Metadata, Viewport } from "next";

import "./globals.css";
import "react-beautiful-color/dist/react-beautiful-color.css";

export const viewport: Viewport = {
  themeColor: "#00373e",
};

export function generateMetadata(): Metadata {
  return buildRootMetadata();
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html className="font-sans" data-marketing-header-compact="false" lang="en" suppressHydrationWarning>
      <head>
        <MarketingHeaderCompactBootstrap />
      </head>
      <body>
        <JsonLd />
        <QueryProvider>
          <AuthProvider>
            <UmamiAnalytics />
            <Providers>
              <AuthModalProvider>{children}</AuthModalProvider>
            </Providers>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
