"use client";

import { LocaleProvider } from "../lib/i18n";

import { PurchaseReturnListener } from "./PurchaseReturnListener";
import { Toaster } from "./shadcn/sonner";
import { TooltipProvider } from "./shadcn/tooltip";
import { ThemeProvider } from "./ThemeProvider";

import type { Locale } from "../lib/i18n/dictionaries";
import type { ReactNode } from "react";

type ProvidersProps = {
  children: ReactNode;
  cookiePresent: boolean;
  initialLocale: Locale;
};

export const Providers = ({ children, cookiePresent, initialLocale }: ProvidersProps) => {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" disableTransitionOnChange enableSystem>
      <TooltipProvider>
        <LocaleProvider cookiePresent={cookiePresent} initialLocale={initialLocale}>
          <PurchaseReturnListener />
          {children}
          <Toaster position="top-center" />
        </LocaleProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
};
