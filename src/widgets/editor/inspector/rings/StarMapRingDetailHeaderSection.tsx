"use client";

import { type ReactNode } from "react";

import { type StarMapElement, type StarMapRingFrame } from "@/entities/project";
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input as ShadcnInput,
} from "@/shared/ui";

import { InspectorPanelHeaderCard } from "../InspectorPanelHeaderCard";

import { StarMapRingDetailToolbar } from "./StarMapRingDetailToolbar";
import { useStarMapRingFrameActions } from "./useStarMapRingFrameActions";

type StarMapRingDetailHeaderSectionProps = {
  element: StarMapElement;
  frame: StarMapRingFrame;
  exportHeader?: ReactNode;
  onBack: () => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const StarMapRingDetailHeaderSection = ({
  element,
  exportHeader,
  frame,
  onBack,
  onConfigChange,
}: StarMapRingDetailHeaderSectionProps) => {
  const {
    closeRename,
    duplicate,
    handleRenameDraftChange,
    handleRenameKeyDown,
    openRename,
    remove,
    renameDraft,
    renameOpen,
    saveRename,
    setRenameOpen,
  } = useStarMapRingFrameActions({
    element,
    frame,
    onBack,
    onConfigChange,
  });

  return (
    <>
      <InspectorPanelHeaderCard
        exportRow={exportHeader}
        selectionRow={
          <StarMapRingDetailToolbar
            frame={frame}
            onBack={onBack}
            onDuplicate={duplicate}
            onOpenRename={openRename}
            onRemove={remove}
          />
        }
      />

      <Dialog onOpenChange={setRenameOpen} open={renameOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Rename ring</DialogTitle>
          </DialogHeader>
          <ShadcnInput
            onChange={handleRenameDraftChange}
            onKeyDown={handleRenameKeyDown}
            placeholder="Ring name"
            value={renameDraft}
          />
          <DialogFooter>
            <Button onClick={closeRename} type="button" variant="outline">
              Close
            </Button>
            <Button onClick={saveRename} type="button">
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
