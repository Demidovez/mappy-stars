"use client";

import { Toaster } from "./shadcn/sonner";
import { TooltipProvider } from "./shadcn/tooltip";
import { ThemeProvider } from "./ThemeProvider";

import type { ReactNode } from "react";

type ProvidersProps = {
  children: ReactNode;
};

export const Providers = ({ children }: ProvidersProps) => {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" disableTransitionOnChange enableSystem>
      <TooltipProvider>
        {children}
        <Toaster position="top-center" />
      </TooltipProvider>
    </ThemeProvider>
  );
};
