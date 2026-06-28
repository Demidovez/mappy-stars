"use client";

import { type ReactNode } from "react";

import { type StarMapElement, type StarMapRingFrame } from "@/entities/project";
import { useLocale } from "@/shared/lib/i18n";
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
  const { t } = useLocale();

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
    t,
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
            t={t}
          />
        }
      />

      <Dialog onOpenChange={setRenameOpen} open={renameOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("starMapRingRenameTitle")}</DialogTitle>
          </DialogHeader>
          <ShadcnInput
            onChange={handleRenameDraftChange}
            onKeyDown={handleRenameKeyDown}
            placeholder={t("starMapRingNamePlaceholder")}
            value={renameDraft}
          />
          <DialogFooter>
            <Button onClick={closeRename} type="button" variant="outline">
              {t("closeNotification")}
            </Button>
            <Button onClick={saveRename} type="button">
              {t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
