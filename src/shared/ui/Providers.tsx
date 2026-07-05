"use client";

import { usePathname } from "next/navigation";

import { isWorkspaceRoute } from "@/shared/lib/workspace-route";

import { Toaster } from "./shadcn/sonner";
import { TooltipProvider } from "./shadcn/tooltip";
import { ThemeProvider } from "./ThemeProvider";

import type { ReactNode } from "react";

type ProvidersProps = {
  children: ReactNode;
};

export const Providers = ({ children }: ProvidersProps) => {
  const pathname = usePathname();
  const workspaceRoute = isWorkspaceRoute(pathname);

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      disableTransitionOnChange
      enableSystem
      forcedTheme={workspaceRoute ? undefined : "light"}
    >
      <TooltipProvider>
        {children}
        <Toaster position="top-center" />
      </TooltipProvider>
    </ThemeProvider>
  );
};
