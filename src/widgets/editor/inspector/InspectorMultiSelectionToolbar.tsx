"use client";

import { ArrowLeftIcon } from "lucide-react";
import { useCallback } from "react";

import { Badge, Button } from "@/shared/ui";

import { INSPECTOR_SELECTION_BACK_BUTTON_CLASS } from "./inspector-panel-header-styles";

type InspectorMultiSelectionToolbarProps = {
  count: number;
  onClearSelection: () => void;
};

export const InspectorMultiSelectionToolbar = ({ count, onClearSelection }: InspectorMultiSelectionToolbarProps) => {
  const handleClearSelection = useCallback(() => {
    onClearSelection();
  }, [onClearSelection]);

  return (
    <>
      <Button
        aria-label="Clear layer selection"
        className={INSPECTOR_SELECTION_BACK_BUTTON_CLASS}
        onClick={handleClearSelection}
        size="icon"
        type="button"
        variant="ghost"
      >
        <ArrowLeftIcon aria-hidden className="size-4" />
      </Button>
      <h3 className="text-base font-semibold leading-none text-foreground">Multiple selection</h3>
      <Badge className="tabular-nums" variant="secondary">
        {count}
      </Badge>
    </>
  );
};
