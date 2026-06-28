"use client";

import { useCallback, useMemo } from "react";

import { type EditorElement, type EditorProject } from "@/entities/project";
import { normalizeStarMapConfig } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

import { EditorSimpleBarScroll } from "../ui/EditorSimpleBarScroll";

import { InspectorCanvasSection } from "./InspectorCanvasSection";
import { InspectorExportHeader } from "./InspectorExportHeader";
import { InspectorMultiSelectionBlock } from "./InspectorMultiSelectionBlock";
import { InspectorPanelHeaderCard } from "./InspectorPanelHeaderCard";
import { InspectorMultiSelectionToolbar, InspectorSingleSelectionToolbar } from "./InspectorPanelSelectionToolbar";
import { InspectorSingleSelectionBlock } from "./InspectorSingleSelectionBlock";
import { StarMapRingDetailHeaderSection } from "./rings/StarMapRingDetailHeaderSection";
import {
  type InspectorColorPickerSession,
  InspectorColorPickerSessionProvider,
} from "./ui/InspectorColorPickerSessionProvider";

import type { ApiUser } from "@/shared/api";

interface InspectorPanelProps {
  isExporting: boolean;
  mapRingFrameEditor: null | { elementId: string; frameId: string };
  project: EditorProject;
  selectedElements: EditorElement[];
  user: ApiUser | null;
  showExportHeader?: boolean;
  onBuyCredits: () => void;
  onClearSelection: () => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onDuplicateLayer: (elementId: string) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  onExportPdf: () => void;
  onExportPng: () => void;
  onMapRingFrameEditorChange: (next: null | { elementId: string; frameId: string }) => void;
  onOpenLayerRename: (payload: { draft: string; elementId: string }) => void;
  onPosterCanvasSizeChange: (posterWidth: number, posterHeight: number) => void;
  onProjectFieldChange: (
    field: keyof Pick<
      EditorProject,
      | "backgroundColor"
      | "posterBackgroundImageVisible"
      | "posterBackgroundObjectFit"
      | "posterBackgroundObjectPosition"
      | "posterBackgroundUserImageId"
      | "posterHeight"
      | "posterWidth"
    >,
    value: boolean | null | number | string,
  ) => void;
  onRemoveLayer: (elementId: string) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  onColorPickerDismiss?: () => void;
  onColorPickerOpen?: () => void;
}

export const InspectorPanel = ({
  project,
  selectedElements,
  user,
  onExportPng,
  onExportPdf,
  onBuyCredits,
  isExporting,
  showExportHeader = true,
  onProjectFieldChange,
  onColorPickerOpen,
  onColorPickerDismiss,
  onPosterCanvasSizeChange,
  onElementChange,
  onConfigChange,
  mapRingFrameEditor,
  onMapRingFrameEditorChange,
  onDuplicateLayer,
  onRemoveLayer,
  onToggleLayerVisibility,
  onOpenLayerRename,
  onClearSelection,
}: InspectorPanelProps) => {
  const { t } = useLocale();

  const colorPickerSessionContextValue = useMemo((): InspectorColorPickerSession => {
    const next: InspectorColorPickerSession = {};

    if (onColorPickerOpen !== undefined) {
      next.onPickerOpen = onColorPickerOpen;
    }

    if (onColorPickerDismiss !== undefined) {
      next.onPickerDismiss = onColorPickerDismiss;
    }

    return next;
  }, [onColorPickerOpen, onColorPickerDismiss]);

  const primaryElement = selectedElements[0] ?? null;
  const multiCount = selectedElements.length;

  const ringDetailFrame = useMemo(() => {
    if (multiCount !== 1 || primaryElement?.type !== "star-map") {
      return undefined;
    }

    if (mapRingFrameEditor?.elementId !== primaryElement.id) {
      return undefined;
    }

    return normalizeStarMapConfig(primaryElement.config).mapRingFrames.find(
      (frame) => frame.id === mapRingFrameEditor.frameId,
    );
  }, [mapRingFrameEditor, multiCount, primaryElement]);

  const handleRingDetailBack = useCallback(() => {
    onMapRingFrameEditorChange(null);
  }, [onMapRingFrameEditorChange]);

  const fixedHeader = useMemo(() => {
    const exportHeader = showExportHeader ? (
      <InspectorExportHeader
        isExporting={isExporting}
        onBuyCredits={onBuyCredits}
        onExportPdf={onExportPdf}
        onExportPng={onExportPng}
        user={user}
      />
    ) : undefined;

    if (multiCount === 0) {
      if (exportHeader === undefined) {
        return null;
      }

      return <InspectorPanelHeaderCard exportRow={exportHeader} />;
    }

    if (ringDetailFrame !== undefined && primaryElement?.type === "star-map") {
      return (
        <StarMapRingDetailHeaderSection
          element={primaryElement}
          exportHeader={exportHeader}
          frame={ringDetailFrame}
          onBack={handleRingDetailBack}
          onConfigChange={onConfigChange}
        />
      );
    }

    if (multiCount === 1 && primaryElement !== null) {
      return (
        <InspectorPanelHeaderCard
          exportRow={exportHeader}
          selectionRow={
            <InspectorSingleSelectionToolbar
              element={primaryElement}
              onClearSelection={onClearSelection}
              onDuplicateLayer={onDuplicateLayer}
              onOpenLayerRename={onOpenLayerRename}
              onRemoveLayer={onRemoveLayer}
              onToggleLayerVisibility={onToggleLayerVisibility}
              t={t}
            />
          }
        />
      );
    }

    return (
      <InspectorPanelHeaderCard
        exportRow={exportHeader}
        selectionRow={<InspectorMultiSelectionToolbar count={multiCount} onClearSelection={onClearSelection} t={t} />}
        selectionRowClassName="flex-wrap"
      />
    );
  }, [
    handleRingDetailBack,
    isExporting,
    multiCount,
    onBuyCredits,
    onClearSelection,
    onConfigChange,
    onDuplicateLayer,
    onExportPdf,
    onExportPng,
    onOpenLayerRename,
    onRemoveLayer,
    onToggleLayerVisibility,
    primaryElement,
    ringDetailFrame,
    showExportHeader,
    t,
    user,
  ]);

  return (
    <InspectorColorPickerSessionProvider value={colorPickerSessionContextValue}>
      <div className={cn("pointer-events-none flex h-full min-h-0 flex-col gap-4 bg-transparent text-card-foreground")}>
        {fixedHeader !== null ? <div className="pointer-events-auto shrink-0">{fixedHeader}</div> : null}

        <EditorSimpleBarScroll className="editor-simplebar--gutter pointer-events-auto">
          <div className="pointer-events-none flex w-full flex-col gap-4 pb-4">
            {multiCount === 0 ? (
              <InspectorCanvasSection
                onPosterCanvasSizeChange={onPosterCanvasSizeChange}
                onProjectFieldChange={onProjectFieldChange}
                project={project}
                user={user}
              />
            ) : multiCount === 1 && primaryElement !== null ? (
              <InspectorSingleSelectionBlock
                hideHeader
                mapRingFrameEditor={mapRingFrameEditor}
                onClearSelection={onClearSelection}
                onConfigChange={onConfigChange}
                onDuplicateLayer={onDuplicateLayer}
                onElementChange={onElementChange}
                onMapRingFrameEditorChange={onMapRingFrameEditorChange}
                onOpenLayerRename={onOpenLayerRename}
                onRemoveLayer={onRemoveLayer}
                onToggleLayerVisibility={onToggleLayerVisibility}
                posterHeight={project.posterHeight}
                posterWidth={project.posterWidth}
                primaryElement={primaryElement}
                t={t}
                user={user}
              />
            ) : (
              <InspectorMultiSelectionBlock
                elements={selectedElements}
                hideHeader
                onClearSelection={onClearSelection}
                onConfigChange={onConfigChange}
                onElementChange={onElementChange}
                posterHeight={project.posterHeight}
                posterWidth={project.posterWidth}
                t={t}
                user={user}
              />
            )}
          </div>
        </EditorSimpleBarScroll>
      </div>
    </InspectorColorPickerSessionProvider>
  );
};
