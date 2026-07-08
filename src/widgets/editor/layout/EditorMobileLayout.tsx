"use client";

import { memo, useCallback, useEffect, useMemo, useState } from "react";

import { Card } from "@/shared/ui";

import { CanvasStage } from "../canvas-stage";
import { ElementTreePanelBody } from "../element-tree/ElementTreePanelBody";
import { InspectorPanel } from "../inspector";
import { EDITOR_PANEL_CARD_CLASS } from "../panel-card-styles";

import {
  buildMobileSelectionKey,
  type EditorLayoutSharedProps,
  type MobileEditorPanel,
  type MobilePanelOverride,
  resolveMobileActivePanel,
} from "./editor-layout-types";
import { EditorMobileSheet } from "./EditorMobileSheet";
import { MobileEditorBottomNav } from "./MobileEditorBottomNav";
import { MobileEditorTopBar } from "./MobileEditorTopBar";

type EditorMobileLayoutProps = EditorLayoutSharedProps;

const EditorMobileLayoutView = ({
  canvas,
  elements,
  isAuthenticated,
  isExporting,
  layerRename,
  mapRingFrameEditor,
  project,
  saveFooterPending,
  selectedElementIds,
  selectedElements,
  user,
  onAdd,
  onClearSelection,
  onColorPickerDismiss,
  onColorPickerOpen,
  onFontFamilyDismiss,
  onFontFamilyOpen,
  onConfigChange,
  onDuplicateLayer,
  onDuplicateProject,
  onElementChange,
  onExportPdf,
  onExportPng,
  onLayerOrderDragActiveIdChange,
  onMoveLayerOrder,
  onMapRingFrameEditorChange,
  onOpenLayerRename,
  onBackgroundFieldChange,
  onPosterCanvasSizeChange,
  onProjectMetaPatched,
  onRemoveLayer,
  onRenameLayer,
  onRevealLayerListRequestHandled,
  onRevealInspectorSectionRequestHandled,
  onSelectLayer,
  onToggleLayerVisibility,
  revealInspectorSectionRequest,
  revealLayerListRequest,
  setLayerRename,
}: EditorMobileLayoutProps) => {
  const [panelOverride, setPanelOverride] = useState<MobilePanelOverride>(null);
  const [dismissedSelectionKey, setDismissedSelectionKey] = useState<null | string>(null);

  useEffect(() => {
    if (revealInspectorSectionRequest === null) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      setPanelOverride("properties");
      setDismissedSelectionKey(null);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [revealInspectorSectionRequest]);

  const selectedCount = selectedElementIds.length;
  const selectionKey = useMemo(() => buildMobileSelectionKey(selectedElementIds), [selectedElementIds]);

  const activePanel = useMemo(
    (): MobileEditorPanel =>
      resolveMobileActivePanel({
        dismissedSelectionKey,
        panelOverride,
        selectedCount,
        selectionKey,
      }),
    [dismissedSelectionKey, panelOverride, selectedCount, selectionKey],
  );

  const dismissPanel = useCallback(() => {
    setPanelOverride("dismissed");
    setDismissedSelectionKey(selectionKey);
  }, [selectionKey]);

  const sheetTitle = useMemo(() => {
    if (activePanel === "layers") {
      return "Layers";
    }

    if (activePanel === "add") {
      return "Add";
    }

    if (activePanel === "properties") {
      return "Properties";
    }

    return "";
  }, [activePanel]);

  const handleSheetOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        dismissPanel();
      }
    },
    [dismissPanel],
  );

  const handlePanelChange = useCallback(
    (panel: MobileEditorPanel) => {
      if (panel === null) {
        dismissPanel();

        return;
      }

      setPanelOverride(panel);
      setDismissedSelectionKey(null);
    },
    [dismissPanel],
  );

  const handleLayerOrderDragChange = useCallback(() => {
    // Skip 3D canvas preview on mobile for performance.
  }, []);

  const layerPanelBody = (
    <ElementTreePanelBody
      elements={elements}
      forcedTab="layers"
      isAuthenticated={isAuthenticated}
      layerRename={layerRename}
      onAdd={onAdd}
      onDuplicateLayer={onDuplicateLayer}
      onLayerOrderDragActiveIdChange={onLayerOrderDragActiveIdChange}
      onLayerOrderDragChange={handleLayerOrderDragChange}
      onMoveLayerOrder={onMoveLayerOrder}
      onRemove={onRemoveLayer}
      onRenameLayer={onRenameLayer}
      onRevealLayerListRequestHandled={onRevealLayerListRequestHandled}
      onSelect={onSelectLayer}
      onToggleLayerVisibility={onToggleLayerVisibility}
      revealLayerListRequest={revealLayerListRequest}
      selectedElementIds={selectedElementIds}
      setLayerRename={setLayerRename}
      showTabs={false}
      touchFriendlyDrag
    />
  );

  const addPanelBody = (
    <ElementTreePanelBody
      elements={elements}
      forcedTab="add"
      isAuthenticated={isAuthenticated}
      layerRename={layerRename}
      onAdd={onAdd}
      onDuplicateLayer={onDuplicateLayer}
      onLayerOrderDragActiveIdChange={onLayerOrderDragActiveIdChange}
      onLayerOrderDragChange={handleLayerOrderDragChange}
      onMoveLayerOrder={onMoveLayerOrder}
      onRemove={onRemoveLayer}
      onRenameLayer={onRenameLayer}
      onRevealLayerListRequestHandled={onRevealLayerListRequestHandled}
      onSelect={onSelectLayer}
      onToggleLayerVisibility={onToggleLayerVisibility}
      revealLayerListRequest={revealLayerListRequest}
      selectedElementIds={selectedElementIds}
      setLayerRename={setLayerRename}
      showTabs={false}
      touchFriendlyDrag
    />
  );

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <MobileEditorTopBar
        isAuthenticated={isAuthenticated}
        isExporting={isExporting}
        onDuplicateProject={onDuplicateProject}
        onExportPdf={onExportPdf}
        onExportPng={onExportPng}
        onProjectMetaPatched={onProjectMetaPatched}
        project={project}
        saveFooterPending={saveFooterPending}
      />

      <div className="relative min-h-0 min-w-0 flex-1 pb-[calc(3.75rem+env(safe-area-inset-bottom))]">
        <CanvasStage {...canvas} isMobile layerOrderDragPreview={false} zoomHudBottomOffsetClassName="bottom-20" />
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-50">
        <MobileEditorBottomNav
          activePanel={activePanel}
          onPanelChange={handlePanelChange}
          selectedCount={selectedCount}
        />
      </div>

      <EditorMobileSheet
        key={activePanel ?? "closed"}
        onOpenChange={handleSheetOpenChange}
        open={activePanel !== null}
        title={sheetTitle}
      >
        {activePanel === "layers" ? (
          <Card className={EDITOR_PANEL_CARD_CLASS} size="sm">
            <div className="flex h-[min(55dvh,480px)] min-h-0 flex-col">{layerPanelBody}</div>
          </Card>
        ) : null}
        {activePanel === "add" ? (
          <Card className={EDITOR_PANEL_CARD_CLASS} size="sm">
            <div className="flex h-[min(55dvh,480px)] min-h-0 flex-col">{addPanelBody}</div>
          </Card>
        ) : null}
        {activePanel === "properties" ? (
          <div className="flex h-[min(65dvh,600px)] min-h-0 flex-col">
            <InspectorPanel
              isExporting={isExporting}
              key={project.id}
              mapRingFrameEditor={mapRingFrameEditor}
              onBackgroundFieldChange={onBackgroundFieldChange}
              onClearSelection={onClearSelection}
              onColorPickerDismiss={onColorPickerDismiss}
              onColorPickerOpen={onColorPickerOpen}
              onConfigChange={onConfigChange}
              onDuplicateLayer={onDuplicateLayer}
              onElementChange={onElementChange}
              onExportPdf={onExportPdf}
              onExportPng={onExportPng}
              onFontFamilyDismiss={onFontFamilyDismiss}
              onFontFamilyOpen={onFontFamilyOpen}
              onMapRingFrameEditorChange={onMapRingFrameEditorChange}
              onOpenLayerRename={onOpenLayerRename}
              onPosterCanvasSizeChange={onPosterCanvasSizeChange}
              onRemoveLayer={onRemoveLayer}
              onRevealInspectorSectionRequestHandled={onRevealInspectorSectionRequestHandled}
              onToggleLayerVisibility={onToggleLayerVisibility}
              project={project}
              revealInspectorSectionRequest={revealInspectorSectionRequest}
              selectedElements={selectedElements}
              showExportHeader={false}
              user={user}
            />
          </div>
        ) : null}
      </EditorMobileSheet>
    </div>
  );
};

// Memoized so EditorShell's local-state re-renders don't recompute the layout
// tree when the shared layout props are unchanged.
export const EditorMobileLayout = memo(EditorMobileLayoutView);
