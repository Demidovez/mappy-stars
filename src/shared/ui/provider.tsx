"use client";

import { LocaleProvider } from "../lib/i18n";

import { Toaster } from "./shadcn/sonner";
import { TooltipProvider } from "./shadcn/tooltip";
import { ThemeProvider } from "./theme-provider";

import type { Locale } from "../lib/i18n/dictionaries";
import type { ReactNode } from "react";

type ProvidersProps = {
  children: ReactNode;
  cookiePresent: boolean;
  initialLocale: Locale;
};

export function Providers({ children, cookiePresent, initialLocale }: ProvidersProps) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <TooltipProvider>
        <LocaleProvider cookiePresent={cookiePresent} initialLocale={initialLocale}>
          {children}
          <Toaster position="top-center" />
        </LocaleProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
