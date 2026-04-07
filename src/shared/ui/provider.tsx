"use client";

import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";

import { AuthProvider } from "@/entities/user";
import { LocaleProvider } from "@/shared/lib/i18n";
import { useEffect, useState } from "react";

export function Providers({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <ChakraProvider value={defaultSystem}>
      <ThemeProvider attribute="class" disableTransitionOnChange>
        <LocaleProvider>
          <AuthProvider>{mounted ? children : <div style={{ visibility: "hidden" }}>{children}</div>}</AuthProvider>
        </LocaleProvider>
      </ThemeProvider>
    </ChakraProvider>
  );
}
