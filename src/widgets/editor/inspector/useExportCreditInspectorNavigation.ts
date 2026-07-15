"use client";

import { useContext } from "react";

import { ExportCreditInspectorNavigationContext } from "./ExportCreditInspectorNavigationProvider";

export function useExportCreditInspectorNavigation() {
  return useContext(ExportCreditInspectorNavigationContext);
}
