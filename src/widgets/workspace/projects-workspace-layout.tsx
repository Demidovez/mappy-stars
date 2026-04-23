"use client";

import { AppSideRail } from "./app-side-rail";

import type { ReactNode } from "react";

export function ProjectsWorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-workspace-layout
      className="flex h-dvh min-h-0 w-full overflow-hidden"
    >
      <AppSideRail />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}
