"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { type ElementType } from "@/entities/project";
import { Card } from "@/shared/ui";

import { CanvasStage } from "../canvas-stage";
import { ElementTreePanelBody } from "../element-tree/ElementTreePanelBody";
import { InspectorPanel } from "../inspector";
import { InspectorFooter } from "../inspector/InspectorFooter";
import { EDITOR_PANEL_CARD_CLASS } from "../panel-card-styles";

import {
  type EditorLayoutSharedProps,
  type MobileEditorPanel,
  type MobilePanelOverride,
  resolveMobileActivePanel,
} from "./editor-layout-types";
import {
  EDITOR_MOBILE_CANVAS_BOTTOM_PAD_CLASS,
  EDITOR_MOBILE_SHEET_BODY_LAYERS_CLASS,
  EDITOR_MOBILE_SHEET_BODY_PROPERTIES_CLASS,
  EDITOR_MOBILE_ZOOM_HUD_BOTTOM_CLASS,
} from "./editor-mobile-chrome";
import { EditorMobileSheet } from "./EditorMobileSheet";
import { MobileEditorBottomNav } from "./MobileEditorBottomNav";
import { MobileEditorTopBar } from "./MobileEditorTopBar";

export type EditorMobileLayoutProps = EditorLayoutSharedProps;

export const EditorMobileLayoutView = ({
  canvas,
  elements,
  isAuthenticated,
  isExporting,
  layerRename,
  project,
  saveFooterPending,
  selectedElementIds,
  selectedElements,
  user,
  onAdd,
  onBuyCredits,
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

  useEffect(() => {
    if (revealInspectorSectionRequest === null) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      setPanelOverride("properties");
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [revealInspectorSectionRequest]);

  const selectedCount = selectedElementIds.length;
  const activePanel = resolveMobileActivePanel(panelOverride);

  const dismissPanel = useCallback(() => {
    setPanelOverride(null);
  }, []);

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

  const handlePanelChange = useCallback((panel: MobileEditorPanel) => {
    setPanelOverride(panel);
  }, []);

  const handleLayerOrderDragChange = useCallback(() => {
    // Skip 3D canvas preview on mobile for performance.
  }, []);

  const handleSelectLayer = useCallback(
    (elementId: string, additive: boolean) => {
      onSelectLayer(elementId, additive);

      // Selecting from Layers/Add opens Properties; canvas selection stays on canvas.
      if (panelOverride === "layers" || panelOverride === "add") {
        setPanelOverride("properties");
      }
    },
    [onSelectLayer, panelOverride],
  );

  const handleAdd = useCallback(
    (elementType: ElementType) => {
      onAdd(elementType);
      setPanelOverride("properties");
    },
    [onAdd],
  );

  const layerPanelBody = (
    <ElementTreePanelBody
      elements={elements}
      forcedTab="layers"
      isAuthenticated={isAuthenticated}
      layerRename={layerRename}
      onAdd={handleAdd}
      onDuplicateLayer={onDuplicateLayer}
      onLayerOrderDragActiveIdChange={onLayerOrderDragActiveIdChange}
      onLayerOrderDragChange={handleLayerOrderDragChange}
      onMoveLayerOrder={onMoveLayerOrder}
      onRemove={onRemoveLayer}
      onRenameLayer={onRenameLayer}
      onRevealLayerListRequestHandled={onRevealLayerListRequestHandled}
      onSelect={handleSelectLayer}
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
      onAdd={handleAdd}
      onDuplicateLayer={onDuplicateLayer}
      onLayerOrderDragActiveIdChange={onLayerOrderDragActiveIdChange}
      onLayerOrderDragChange={handleLayerOrderDragChange}
      onMoveLayerOrder={onMoveLayerOrder}
      onRemove={onRemoveLayer}
      onRenameLayer={onRenameLayer}
      onRevealLayerListRequestHandled={onRevealLayerListRequestHandled}
      onSelect={handleSelectLayer}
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

      <div className={`relative min-h-0 min-w-0 flex-1 ${EDITOR_MOBILE_CANVAS_BOTTOM_PAD_CLASS}`}>
        <CanvasStage
          {...canvas}
          isMobile
          layerOrderDragPreview={false}
          zoomHudBottomOffsetClassName={EDITOR_MOBILE_ZOOM_HUD_BOTTOM_CLASS}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-50">
        <MobileEditorBottomNav
          activePanel={activePanel}
          onPanelChange={handlePanelChange}
          selectedCount={selectedCount}
        />
      </div>

      {/* Remount on panel change so vaul remeasures drawer height (layers/add vs properties differ). */}
      <EditorMobileSheet
        key={activePanel ?? "closed"}
        onOpenChange={handleSheetOpenChange}
        open={activePanel !== null}
        title={sheetTitle}
      >
        {activePanel === "layers" ? (
          <Card className={EDITOR_PANEL_CARD_CLASS} size="sm">
            <div className={EDITOR_MOBILE_SHEET_BODY_LAYERS_CLASS}>{layerPanelBody}</div>
          </Card>
        ) : null}
        {activePanel === "add" ? (
          <Card className={EDITOR_PANEL_CARD_CLASS} size="sm">
            <div className={EDITOR_MOBILE_SHEET_BODY_LAYERS_CLASS}>{addPanelBody}</div>
          </Card>
        ) : null}
        {activePanel === "properties" ? (
          <div className={EDITOR_MOBILE_SHEET_BODY_PROPERTIES_CLASS}>
            <div className="flex min-h-0 flex-1 flex-col">
              <InspectorPanel
                isExporting={isExporting}
                key={project.id}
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
            <Card className={`mt-3 shrink-0 ${EDITOR_PANEL_CARD_CLASS}`} size="sm">
              <div className="flex flex-col gap-4 px-4 py-3">
                <InspectorFooter
                  isAuthenticated={isAuthenticated}
                  onBuyCredits={onBuyCredits}
                  saveFooterPending={saveFooterPending}
                  user={user}
                />
              </div>
            </Card>
          </div>
        ) : null}
      </EditorMobileSheet>
    </div>
  );
};
