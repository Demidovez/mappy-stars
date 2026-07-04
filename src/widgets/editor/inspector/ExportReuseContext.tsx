"use client";

import { createContext, type ReactNode, useContext } from "react";

import { type ExportFormat } from "@/shared/lib/export-credit-pricing";

/**
 * Formats that can be re-downloaded for free right now — i.e. the current project
 * state was already exported this session and hasn't changed since. Kept in a
 * context so the export header can read it without threading a prop through every
 * editor layout component (and without touching the memoized layout props).
 */
const ExportReuseContext = createContext<readonly ExportFormat[]>([]);

export const ExportReuseProvider = ({
  freeReexportFormats,
  children,
}: {
  children: ReactNode;
  freeReexportFormats: readonly ExportFormat[];
}) => {
  return <ExportReuseContext.Provider value={freeReexportFormats}>{children}</ExportReuseContext.Provider>;
};

export function useFreeReexportFormats(): readonly ExportFormat[] {
  return useContext(ExportReuseContext);
}
