"use client";

import { memo } from "react";

import { CanvasStage } from "../canvas-stage";
import { ElementTreePanel } from "../element-tree";
import { InspectorPanel } from "../inspector";

import { type EditorLayoutSharedProps } from "./editor-layout-types";

type EditorDesktopLayoutProps = EditorLayoutSharedProps;

const EditorDesktopLayoutView = ({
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
  onLayerOrderDragChange,
  onLayerOrderPreviewChange,
  onMapRingFrameEditorChange,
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
}: EditorDesktopLayoutProps) => {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="absolute inset-0 z-0 min-h-0 min-w-0">
        <CanvasStage {...canvas} isMobile={false} />
      </div>

      <div className="pointer-events-none absolute inset-y-0 left-0 z-20 flex h-full w-[300px] min-h-0 shrink-0 flex-col py-3 pr-3 pl-4">
        <div className="flex h-full min-h-0 flex-col">
          <ElementTreePanel
            elements={elements}
            isAuthenticated={isAuthenticated}
            layerRename={layerRename}
            onAdd={onAdd}
            onBuyCredits={onBuyCredits}
            onDuplicateLayer={onDuplicateLayer}
            onDuplicateProject={onDuplicateProject}
            onLayerOrderDragActiveIdChange={onLayerOrderDragActiveIdChange}
            onLayerOrderDragChange={onLayerOrderDragChange}
            onLayerOrderPreviewChange={onLayerOrderPreviewChange}
            onMoveLayerOrder={onMoveLayerOrder}
            onProjectMetaPatched={onProjectMetaPatched}
            onRemove={onRemoveLayer}
            onRenameLayer={onRenameLayer}
            onRevealLayerListRequestHandled={onRevealLayerListRequestHandled}
            onSelect={onSelectLayer}
            onToggleLayerVisibility={onToggleLayerVisibility}
            projectId={project.id}
            projectName={project.name}
            revealLayerListRequest={revealLayerListRequest}
            saveFooterPending={saveFooterPending}
            selectedElementIds={selectedElementIds}
            setLayerRename={setLayerRename}
            user={user}
          />
        </div>
      </div>

      <div className="pointer-events-none absolute inset-y-0 right-0 z-20 flex h-full w-[320px] min-h-0 shrink-0 flex-col pt-3 pr-4 pl-3">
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
          showExportHeader
          user={user}
        />
      </div>
    </div>
  );
};

// Memoized so EditorShell re-renders driven by its own local state (dialogs,
// drag previews, export bookkeeping) don't recompute the whole editor tree when
// the shared layout props are unchanged.
export const EditorDesktopLayout = memo(EditorDesktopLayoutView);
