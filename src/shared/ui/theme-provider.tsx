"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import * as React from "react";

type ThemeProviderProps = React.ComponentProps<typeof NextThemesProvider>;

// next-themes renders an inline <script> to avoid theme flash (FOUC).
// React 19 warns about any <script> in a component; the script still runs
// during SSR. Filter only this specific dev warning. Shadcn/Next.js guide:
// https://github.com/shadcn-ui/ui/issues/10104
if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
  const originalConsoleError = console.error;

  console.error = (...args: unknown[]) => {
    const head = typeof args[0] === "string" ? args[0] : args[0] instanceof Error ? args[0].message : "";

    // next-themes injects an inline script; React 19 warns in dev.
    if (head.includes("Encountered a script tag")) {
      return;
    }

    // Next.js 16 passes route `params` / `searchParams` as Promises; dev overlays that
    // enumerate props (e.g. pointer → getReactComponentInfo) log false positives.
    const mentionsReactUse = head.includes("React.use()");

    const mentionsParamsEnumeration =
      head.includes("params are being enumerated") ||
      head.includes("The keys of `searchParams` were accessed directly") ||
      head.includes("searchParams.nodeType") ||
      head.includes("A searchParam property was accessed directly");

    if (mentionsReactUse && mentionsParamsEnumeration) {
      return;
    }

    originalConsoleError(...args);
  };
}

export const ThemeProvider = ({ children, ...props }: ThemeProviderProps) => {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
};
