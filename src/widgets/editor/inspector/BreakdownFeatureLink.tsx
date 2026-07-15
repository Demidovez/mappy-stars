"use client";

import { type ReactNode, useCallback } from "react";

import { type useExportCreditInspectorNavigation } from "./useExportCreditInspectorNavigation";

import type { ExportCreditInspectorFeature } from "./inspector-section-targets";

const BREAKDOWN_LINK_CLASS =
  "cursor-pointer text-left underline-offset-2 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-sm";

type BreakdownFeatureLinkProps = {
  children: ReactNode;
  feature: ExportCreditInspectorFeature;
  navigation: ReturnType<typeof useExportCreditInspectorNavigation>;
  onClose: () => void;
};

export const BreakdownFeatureLink = ({ children, feature, navigation, onClose }: BreakdownFeatureLinkProps) => {
  const handleClick = useCallback(() => {
    onClose();
    navigation?.navigateToExportCreditFeature(feature);
  }, [feature, navigation, onClose]);

  if (navigation === null) {
    return <span>{children}</span>;
  }

  return (
    <button className={BREAKDOWN_LINK_CLASS} onClick={handleClick} type="button">
      {children}
    </button>
  );
};
