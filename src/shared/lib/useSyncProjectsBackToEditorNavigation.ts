"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect } from "react";

import { syncProjectsBackToEditorPath } from "./projects-back-to-editor";

export function useSyncProjectsBackToEditorNavigation(): void {
  const pathname = usePathname();

  useLayoutEffect(() => {
    syncProjectsBackToEditorPath(pathname);
  }, [pathname]);
}
