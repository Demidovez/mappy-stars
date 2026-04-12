"use client";

import { LocaleProvider } from "../lib/i18n";

import { Toaster } from "./shadcn/sonner";
import { TooltipProvider } from "./shadcn/tooltip";
import { ThemeProvider } from "./theme-provider";

import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <TooltipProvider>
        <LocaleProvider>
          {children}
          <Toaster position="top-center" />
        </LocaleProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
