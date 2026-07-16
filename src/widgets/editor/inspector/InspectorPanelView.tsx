"use client";

import { useMemo } from "react";

import { type EditorElement, type EditorProject } from "@/entities/project";
import { cn } from "@/shared/lib/utils";
import { useDismissInspectorDropdownsOnSelectionChange } from "@/widgets/editor/inspector/ui/useDismissInspectorDropdownsOnSelectionChange";

import { type OnBackgroundFieldChange, type OnPosterCanvasSizeChange } from "../layout/editor-layout-types";
import { EditorSimpleBarScroll } from "../ui/EditorSimpleBarScroll";

import { useRevealInspectorSection } from "./hooks/useRevealInspectorSection";
import { InspectorCanvasSection } from "./InspectorCanvasSection";
import { InspectorExportHeader } from "./InspectorExportHeader";
import { InspectorMultiSelectionBlock } from "./InspectorMultiSelectionBlock";
import { InspectorMultiSelectionToolbar } from "./InspectorMultiSelectionToolbar";
import { InspectorPanelHeaderCard } from "./InspectorPanelHeaderCard";
import { InspectorSingleSelectionBlock } from "./InspectorSingleSelectionBlock";
import { InspectorSingleSelectionToolbar } from "./InspectorSingleSelectionToolbar";
import {
  type InspectorColorPickerSession,
  InspectorColorPickerSessionProvider,
} from "./ui/InspectorColorPickerSessionProvider";

import type { RevealInspectorSectionRequest } from "./inspector-section-targets";
import type { ApiUser } from "@/shared/api";

export interface InspectorPanelProps {
  isExporting: boolean;
  onBackgroundFieldChange: OnBackgroundFieldChange;
  onPosterCanvasSizeChange: OnPosterCanvasSizeChange;
  project: EditorProject;
  selectedElements: EditorElement[];
  user: ApiUser | null;
  revealInspectorSectionRequest?: null | RevealInspectorSectionRequest;
  showExportHeader?: boolean;
  onClearSelection: () => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onDuplicateLayer: (elementId: string) => void;
  onElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  onExportPdf: () => void;
  onExportPng: () => void;
  onOpenLayerRename: (payload: { draft: string; elementId: string }) => void;
  onRemoveLayer: (elementId: string) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  onColorPickerDismiss?: () => void;
  onColorPickerOpen?: () => void;
  onFontFamilyDismiss?: () => void;
  onFontFamilyOpen?: () => void;
  onRevealInspectorSectionRequestHandled?: () => void;
}

export const InspectorPanelView = ({
  project,
  selectedElements,
  user,
  onExportPng,
  onExportPdf,
  isExporting,
  showExportHeader = true,
  onBackgroundFieldChange,
  onColorPickerOpen,
  onColorPickerDismiss,
  onFontFamilyOpen,
  onFontFamilyDismiss,
  onPosterCanvasSizeChange,
  onElementChange,
  onConfigChange,
  onDuplicateLayer,
  onRemoveLayer,
  onToggleLayerVisibility,
  onOpenLayerRename,
  onClearSelection,
  revealInspectorSectionRequest = null,
  onRevealInspectorSectionRequestHandled,
}: InspectorPanelProps) => {
  const colorPickerSessionContextValue = useMemo((): InspectorColorPickerSession => {
    const next: InspectorColorPickerSession = {};

    if (onColorPickerOpen !== undefined) {
      next.onPickerOpen = onColorPickerOpen;
    }

    if (onColorPickerDismiss !== undefined) {
      next.onPickerDismiss = onColorPickerDismiss;
    }

    if (onFontFamilyOpen !== undefined) {
      next.onFontFamilyOpen = onFontFamilyOpen;
    }

    if (onFontFamilyDismiss !== undefined) {
      next.onFontFamilyDismiss = onFontFamilyDismiss;
    }

    return next;
  }, [onColorPickerDismiss, onColorPickerOpen, onFontFamilyDismiss, onFontFamilyOpen]);

  const primaryElement = selectedElements[0] ?? null;
  const multiCount = selectedElements.length;

  useDismissInspectorDropdownsOnSelectionChange(primaryElement?.id ?? null);

  const { highlightState, registerSectionRef } = useRevealInspectorSection({
    onRevealInspectorSectionRequestHandled,
    revealInspectorSectionRequest,
    selectedElementCount: multiCount,
    selectedElementId: primaryElement?.id ?? null,
  });

  const posterSizeHighlightRequestId = highlightState?.sectionId === "poster-size" ? highlightState.requestId : null;

  const layerSettingsHighlightRequestId =
    highlightState?.sectionId === "layer-settings" ? highlightState.requestId : null;

  const starMapFrameHighlightRequestId =
    highlightState?.sectionId === "star-map-frame" ? highlightState.requestId : null;

  const fixedHeader = useMemo(() => {
    const exportHeader = showExportHeader ? (
      <InspectorExportHeader
        isExporting={isExporting}
        onExportPdf={onExportPdf}
        onExportPng={onExportPng}
        project={project}
      />
    ) : undefined;

    if (multiCount === 0) {
      if (exportHeader === undefined) {
        return null;
      }

      return <InspectorPanelHeaderCard exportRow={exportHeader} />;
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
            />
          }
        />
      );
    }

    return (
      <InspectorPanelHeaderCard
        exportRow={exportHeader}
        selectionRow={<InspectorMultiSelectionToolbar count={multiCount} onClearSelection={onClearSelection} />}
        selectionRowClassName="flex-wrap"
      />
    );
  }, [
    isExporting,
    multiCount,
    onClearSelection,
    onDuplicateLayer,
    onExportPdf,
    onExportPng,
    onOpenLayerRename,
    onRemoveLayer,
    onToggleLayerVisibility,
    primaryElement,
    showExportHeader,
    project,
  ]);

  return (
    <InspectorColorPickerSessionProvider value={colorPickerSessionContextValue}>
      <div className={cn("pointer-events-none flex h-full min-h-0 flex-col gap-4 bg-transparent text-card-foreground")}>
        {fixedHeader !== null ? <div className="pointer-events-auto shrink-0">{fixedHeader}</div> : null}

        <div className="pointer-events-none flex min-h-0 flex-1 flex-col">
          <div className="pointer-events-auto flex h-[min(100%,max-content)] max-h-full min-h-0 w-full flex-col">
            <EditorSimpleBarScroll className="editor-simplebar--gutter h-full max-h-full w-full">
              <div className="pointer-events-none flex w-full flex-col gap-4 pb-4">
                {multiCount === 0 ? (
                  <InspectorCanvasSection
                    highlightRequestId={posterSizeHighlightRequestId}
                    onBackgroundFieldChange={onBackgroundFieldChange}
                    onPosterCanvasSizeChange={onPosterCanvasSizeChange}
                    onSectionRefChange={registerSectionRef}
                    project={project}
                    user={user}
                  />
                ) : multiCount === 1 && primaryElement !== null ? (
                  <InspectorSingleSelectionBlock
                    elements={project.config.elements}
                    hideHeader
                    highlightRequestId={layerSettingsHighlightRequestId}
                    onClearSelection={onClearSelection}
                    onConfigChange={onConfigChange}
                    onDuplicateLayer={onDuplicateLayer}
                    onElementChange={onElementChange}
                    onOpenLayerRename={onOpenLayerRename}
                    onRemoveLayer={onRemoveLayer}
                    onSectionRefChange={registerSectionRef}
                    onToggleLayerVisibility={onToggleLayerVisibility}
                    posterHeight={project.config.height}
                    posterWidth={project.config.width}
                    primaryElement={primaryElement}
                    starMapFrameHighlightRequestId={starMapFrameHighlightRequestId}
                    user={user}
                  />
                ) : (
                  <InspectorMultiSelectionBlock
                    elements={selectedElements}
                    hideHeader
                    onClearSelection={onClearSelection}
                    onConfigChange={onConfigChange}
                    onElementChange={onElementChange}
                    posterHeight={project.config.height}
                    posterWidth={project.config.width}
                    projectElements={project.config.elements}
                    user={user}
                  />
                )}
              </div>
            </EditorSimpleBarScroll>
          </div>
        </div>
      </div>
    </InspectorColorPickerSessionProvider>
  );
};
