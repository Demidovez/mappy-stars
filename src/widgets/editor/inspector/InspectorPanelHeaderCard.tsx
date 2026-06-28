import { type ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

import {
  INSPECTOR_PANEL_HEADER_CARD_CONTENT_CLASS,
  INSPECTOR_PANEL_HEADER_ROW_CLASS,
} from "./inspector-panel-header-styles";
import { InspectorSectionCard } from "./InspectorSectionCard";

type InspectorPanelHeaderCardProps = {
  exportRow?: ReactNode;
  selectionRow?: ReactNode;
  selectionRowClassName?: string;
};

export const InspectorPanelHeaderCard = ({
  exportRow,
  selectionRow,
  selectionRowClassName,
}: InspectorPanelHeaderCardProps) => {
  const hasExportRow = exportRow !== undefined;
  const hasSelectionRow = selectionRow !== undefined;

  if (!hasExportRow && !hasSelectionRow) {
    return null;
  }

  return (
    <InspectorSectionCard
      contentClassName={cn(INSPECTOR_PANEL_HEADER_CARD_CONTENT_CLASS, hasExportRow && hasSelectionRow ? "gap-3" : null)}
    >
      {hasExportRow ? <div className={INSPECTOR_PANEL_HEADER_ROW_CLASS}>{exportRow}</div> : null}
      {hasSelectionRow ? (
        <div className={cn(INSPECTOR_PANEL_HEADER_ROW_CLASS, "gap-2", selectionRowClassName)}>{selectionRow}</div>
      ) : null}
    </InspectorSectionCard>
  );
};
