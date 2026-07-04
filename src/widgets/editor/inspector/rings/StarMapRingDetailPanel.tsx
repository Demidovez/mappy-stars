"use client";

import { useCallback } from "react";

import { type StarMapElement, type StarMapRingFrame, type StarMapRingLineStyle } from "@/entities/project";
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
    { value: "solid", label: "Solid" },
    { value: "dashed", label: "Dashed" },
    { value: "dotted", label: "Dotted" },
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
      )}

      <InspectorSectionCard title="Ring settings">
        <RingField label="Frame color">
          <ColorInput onChange={handleColorChange} value={frame.color} />
        </RingField>

        <RingField label="Inset (cm)">
          <CmBackedPosterPxInput onKeyDown={handleInsetKeyDown} onPxChange={handleInsetPxChange} px={frame.inset} />
        </RingField>

        <RingField label="Line style">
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

        <RingField label="Thickness (cm)">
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
