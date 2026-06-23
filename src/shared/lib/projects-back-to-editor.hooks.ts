"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useSyncExternalStore } from "react";

import {
  readProjectsBackToEditorProjectId,
  subscribeProjectsBackToEditorProjectId,
  syncProjectsBackToEditorPath,
} from "./projects-back-to-editor";

export function useProjectsBackToEditorProjectId(): null | string {
  return useSyncExternalStore(subscribeProjectsBackToEditorProjectId, readProjectsBackToEditorProjectId, () => null);
}

export function useSyncProjectsBackToEditorNavigation(): void {
  const pathname = usePathname();

  useLayoutEffect(() => {
    syncProjectsBackToEditorPath(pathname);
  }, [pathname]);
}
