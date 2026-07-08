"use client";

import { createContext, type ReactNode, useContext } from "react";

import { type ExportCreditInspectorFeature } from "./inspector-section-targets";

type ExportCreditInspectorNavigationContextValue = {
  navigateToExportCreditFeature: (feature: ExportCreditInspectorFeature) => void;
};

const ExportCreditInspectorNavigationContext = createContext<ExportCreditInspectorNavigationContextValue | null>(null);

export const ExportCreditInspectorNavigationProvider = ({
  children,
  navigateToExportCreditFeature,
}: {
  children: ReactNode;
  navigateToExportCreditFeature: (feature: ExportCreditInspectorFeature) => void;
}) => {
  return (
    <ExportCreditInspectorNavigationContext.Provider value={{ navigateToExportCreditFeature }}>
      {children}
    </ExportCreditInspectorNavigationContext.Provider>
  );
};

export function useExportCreditInspectorNavigation(): ExportCreditInspectorNavigationContextValue | null {
  return useContext(ExportCreditInspectorNavigationContext);
}
