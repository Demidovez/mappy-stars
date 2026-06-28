"use client";

import { useCallback } from "react";

import { type StarMapElement, type StarMapRingFrame, type StarMapRingLineStyle } from "@/entities/project";
import { useLocale } from "@/shared/lib/i18n";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import {
  Button,
  CmBackedPosterPxInput,
  ColorInput,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Input as ShadcnInput,
} from "@/shared/ui";

import { InspectorPanelHeaderCard } from "../InspectorPanelHeaderCard";
import { InspectorSectionCard } from "../InspectorSectionCard";

import { RingField } from "./RingField";
import { StarMapRingDetailToolbar } from "./StarMapRingDetailToolbar";
import { useStarMapRingFrameActions } from "./useStarMapRingFrameActions";

type StarMapRingDetailPanelProps = {
  element: StarMapElement;
  frame: StarMapRingFrame;
  hideHeader?: boolean;
  onBack: () => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const StarMapRingDetailPanel = ({
  element,
  frame,
  hideHeader = false,
  onConfigChange,
  onBack,
}: StarMapRingDetailPanelProps) => {
  const { t } = useLocale();

  const {
    closeRename,
    duplicate,
    handleRenameDraftChange,
    handleRenameKeyDown,
    openRename,
    patchFrame,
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

  const handleColorChange = useCallback(
    (next: string) => {
      patchFrame({ color: next });
    },
    [patchFrame],
  );

  const handleInsetPxChange = useCallback(
    (nextPx: number) => {
      patchFrame({ inset: Math.max(0, nextPx) });
    },
    [patchFrame],
  );

  const handleInsetKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => frame.inset,
        applyPx: (nextPx) => patchFrame({ inset: Math.max(0, nextPx) }),
        minPx: 0,
      });
    },
    [frame.inset, patchFrame],
  );

  const handleLineStyleChange = useCallback(
    (value: string) => {
      patchFrame({ lineStyle: value as StarMapRingLineStyle });
    },
    [patchFrame],
  );

  const handleStrokeWidthPxChange = useCallback(
    (nextPx: number) => {
      patchFrame({ strokeWidth: Math.min(512, Math.max(1, nextPx)) });
    },
    [patchFrame],
  );

  const handleStrokeWidthKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => frame.strokeWidth,
        applyPx: (nextPx) =>
          patchFrame({
            strokeWidth: Math.min(512, Math.max(1, nextPx)),
          }),
        minPx: 1,
        maxPx: 512,
      });
    },
    [frame.strokeWidth, patchFrame],
  );

  const lineOptions: Array<{ label: string; value: StarMapRingLineStyle }> = [
    { value: "solid", label: t("starMapRingLineSolid") },
    { value: "dashed", label: t("starMapRingLineDashed") },
    { value: "dotted", label: t("starMapRingLineDotted") },
  ];

  return (
    <>
      {hideHeader ? null : (
        <>
          <InspectorPanelHeaderCard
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
      )}

      <InspectorSectionCard title={t("inspectorSectionRingSettings")}>
        <RingField label={t("frameColor")}>
          <ColorInput onChange={handleColorChange} value={frame.color} />
        </RingField>

        <RingField label={t("starMapRingInset")}>
          <CmBackedPosterPxInput onKeyDown={handleInsetKeyDown} onPxChange={handleInsetPxChange} px={frame.inset} />
        </RingField>

        <RingField label={t("starMapRingLineStyle")}>
          <Select onValueChange={handleLineStyleChange} value={frame.lineStyle}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {lineOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </RingField>

        <RingField label={t("starMapRingStrokeWidth")}>
          <CmBackedPosterPxInput
            onKeyDown={handleStrokeWidthKeyDown}
            onPxChange={handleStrokeWidthPxChange}
            px={frame.strokeWidth}
          />
        </RingField>
      </InspectorSectionCard>
    </>
  );
};
