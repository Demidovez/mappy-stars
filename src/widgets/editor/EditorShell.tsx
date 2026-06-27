import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";

import {
  createInitialEditorState,
  type EditorElement,
  type EditorProject,
  editorReducer,
  getSelectedElements,
} from "@/entities/project";
import { useAuth } from "@/entities/user";
import { useExportPoster, useSaveProject } from "@/features/save-project";
import { usePlusCheckout } from "@/shared/hooks/usePlusCheckout";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { ProjectsPlusUpgradeDialog } from "@/widgets/page-projects/ProjectsPlusUpgradeDialog";

import { CanvasStage } from "./canvas-stage";
import { ElementTreePanel } from "./element-tree";
import { useEditorAutosave } from "./hooks/useEditorAutosave";
import { useEditorCommands } from "./hooks/useEditorCommands";
import { useEditorHistory } from "./hooks/useEditorHistory";
import { useEditorKeyboardShortcuts } from "./hooks/useEditorKeyboardShortcuts";
import { useEditorSelection } from "./hooks/useEditorSelection";
import { useMapRingFrameEditor } from "./hooks/useMapRingFrameEditor";
import { useProjectActions } from "./hooks/useProjectActions";
import { useProjectSave } from "./hooks/useProjectSave";
import { useStarMapRasterRefresh } from "./hooks/useStarMapRasterRefresh";
import { InspectorPanel } from "./inspector";
import { BuyCreditsModal } from "./ui/BuyCreditsModal";
import "./ui/editor-simplebar.css";

interface EditorShellProps {
  initialProject: EditorProject;
  /** When set, editor saves use the guest API (no authenticated session). */
  guestToken?: null | string;
}

export const EditorShell = ({ initialProject, guestToken = null }: EditorShellProps) => {
  const router = useRouter();
  const { session, refreshProfile } = useAuth();
  const sessionRef = useRef(session);
  const hasPlusPlan = userHasPlusPlan(session?.user.subscriptionTier);
  const { startPlusCheckout } = usePlusCheckout({ source: "editor" });

  useLayoutEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const { t, locale } = useLocale();
  const { save, isSaving } = useSaveProject(guestToken);
  // Refresh the profile after a successful export so the credit balance updates.
  const { exportPoster, isExporting } = useExportPoster(() => void refreshProfile());
  const [buyCreditsOpen, setBuyCreditsOpen] = useState(false);
  const [buyCreditsInsufficient, setBuyCreditsInsufficient] = useState(false);
  const [projectsPlusUpgradeOpen, setProjectsPlusUpgradeOpen] = useState(false);
  const [exportPdfPlusUpgradeOpen, setExportPdfPlusUpgradeOpen] = useState(false);

  const openBuyCredits = useCallback(() => {
    if (!hasPlusPlan) {
      void startPlusCheckout();

      return;
    }

    setBuyCreditsInsufficient(false);
    setBuyCreditsOpen(true);
  }, [hasPlusPlan, startPlusCheckout]);

  const openBuyCreditsInsufficient = useCallback(() => {
    if (!hasPlusPlan) {
      void startPlusCheckout();

      return;
    }

    setBuyCreditsInsufficient(true);
    setBuyCreditsOpen(true);
  }, [hasPlusPlan, startPlusCheckout]);

  const openProjectsPlusUpgrade = useCallback(() => {
    setProjectsPlusUpgradeOpen(true);
  }, []);

  const openExportPdfPlusUpgrade = useCallback(() => {
    setExportPdfPlusUpgradeOpen(true);
  }, []);

  const [state, dispatchRaw] = useReducer(editorReducer, createInitialEditorState(initialProject));
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  });

  const [layerOrderDragPreview, setLayerOrderDragPreview] = useState(false);
  const [layerOrderPreviewElements, setLayerOrderPreviewElements] = useState<EditorElement[] | null>(null);
  const [layerOrderDragActiveId, setLayerOrderDragActiveId] = useState<null | string>(null);

  const [layerRename, setLayerRename] = useState<null | {
    draft: string;
    elementId: string;
  }>(null);

  const history = useEditorHistory({ stateRef, dispatchRaw });
  const { dispatchWithHistory, undo, redo, canUndo, canRedo } = history;
  const { mapRingFrameEditor, setMapRingFrameEditor } = useMapRingFrameEditor(state);

  const { flushSaveHolderRef, pendingStarMapRasterRefreshRef } = useProjectSave({
    stateRef,
    sessionRef,
    dispatchRaw,
    save,
    locale,
    t,
  });

  const autosave = useEditorAutosave({ state, stateRef, flushSaveHolderRef });

  const rasterRefresh = useStarMapRasterRefresh({
    state,
    stateRef,
    sessionRef,
    dispatchRaw,
    pendingStarMapRasterRefreshRef,
  });

  const selection = useEditorSelection({ stateRef, dispatchWithHistory });
  const commands = useEditorCommands({ stateRef, dispatchWithHistory, locale });

  const projectActions = useProjectActions({
    stateRef,
    flushSaveHolderRef,
    session,
    locale,
    router,
    exportPoster,
    onExportPdfRequiresPlus: openExportPdfPlusUpgrade,
    onInsufficientCredits: openBuyCreditsInsufficient,
    onProjectQuotaExceeded: openProjectsPlusUpgrade,
    t,
  });

  useEditorKeyboardShortcuts({
    stateRef,
    dispatchWithHistory,
    undo,
    redo,
    hasPast: history.hasPast,
    hasFuture: history.hasFuture,
  });

  useEffect(() => {
    dispatchWithHistory({ type: "load", project: initialProject });
  }, [initialProject, dispatchWithHistory]);

  useEffect(() => {
    document.title = `${state.project.name} | Mappy-Stars`;
  }, [state.project.name]);

  const selectedElements = useMemo(() => getSelectedElements(state), [state]);
  const hasUndoRedo = canUndo || canRedo;

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden bg-background text-foreground transition-colors duration-200",
      )}
    >
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden xl:block">
        <div className="order-2 min-h-0 min-w-0 flex-1 xl:absolute xl:inset-0 xl:z-0">
          <CanvasStage
            canRedo={canRedo}
            canUndo={canUndo}
            historyHudVisible={hasUndoRedo}
            isAuthenticated={Boolean(session)}
            layerOrderDragActiveId={layerOrderDragActiveId}
            layerOrderDragPreview={layerOrderDragPreview}
            layerOrderPreviewElements={layerOrderPreviewElements}
            onCanvasElementDragEnd={autosave.onCanvasElementDragEnd}
            onCanvasElementDragStart={autosave.onCanvasElementDragStart}
            onMarqueeSelect={selection.handleMarqueeSelect}
            onMoveElements={commands.handleMoveElements}
            onMoveGestureStart={history.onMoveGestureStart}
            onRedo={redo}
            onRemoveSelected={commands.handleRemoveSelected}
            onRevealCanvasSelectionRequestHandled={selection.handleRevealCanvasSelectionRequestHandled}
            onSelect={selection.handleCanvasSelect}
            onStarMapResize={rasterRefresh.onStarMapResize}
            onStarMapResizeGestureEnd={rasterRefresh.onStarMapResizeGestureEnd}
            onUndo={undo}
            project={state.project}
            revealCanvasSelectionRequest={selection.revealCanvasSelectionRequest}
            selectedElementIds={state.selectedElementIds}
          />
        </div>

        <div className="pointer-events-none order-1 z-20 flex h-full min-h-0 shrink-0 flex-col py-3 pr-3 pl-4 xl:absolute xl:inset-y-0 xl:left-0 xl:w-[300px]">
          <div className="pointer-events-auto flex h-full min-h-0 flex-col">
            <ElementTreePanel
              elements={state.project.elements}
              isAuthenticated={Boolean(session)}
              layerRename={layerRename}
              onAdd={commands.handleAddElement}
              onDuplicateLayer={commands.handleDuplicateLayer}
              onDuplicateProject={projectActions.handleDuplicateProject}
              onLayerOrderDragActiveIdChange={setLayerOrderDragActiveId}
              onLayerOrderDragChange={setLayerOrderDragPreview}
              onLayerOrderPreviewChange={setLayerOrderPreviewElements}
              onMoveLayerOrder={commands.handleMoveLayerOrder}
              onProjectMetaPatched={commands.handleProjectMetaPatched}
              onRemove={commands.handleRemoveLayer}
              onRenameLayer={commands.handleRenameLayer}
              onRevealLayerListRequestHandled={selection.handleRevealLayerListRequestHandled}
              onSelect={selection.handleLayerSelect}
              onToggleLayerVisibility={commands.handleToggleLayerVisibility}
              projectId={state.project.id}
              projectName={state.project.name}
              revealLayerListRequest={selection.revealLayerListRequest}
              saveFooterPending={autosave.autosaveFooterVisible || isSaving}
              selectedElementIds={state.selectedElementIds}
              setLayerRename={setLayerRename}
              user={session?.user ?? null}
            />
          </div>
        </div>

        <div className="pointer-events-none order-3 z-20 flex h-full min-h-0 shrink-0 flex-col pt-3 pl-3 pr-4 xl:absolute xl:inset-y-0 xl:right-0 xl:w-[320px]">
          <InspectorPanel
            isExporting={isExporting}
            key={state.project.id}
            mapRingFrameEditor={mapRingFrameEditor}
            onBuyCredits={openBuyCredits}
            onClearSelection={selection.handleClearSelection}
            onColorPickerDismiss={autosave.handleInspectorColorPickerDismiss}
            onColorPickerOpen={autosave.handleInspectorColorPickerOpen}
            onConfigChange={commands.handleConfigChange}
            onDuplicateLayer={commands.handleDuplicateLayer}
            onElementChange={commands.handleElementChange}
            onExportPdf={projectActions.handleExportPdf}
            onExportPng={projectActions.handleExportPng}
            onMapRingFrameEditorChange={setMapRingFrameEditor}
            onOpenLayerRename={setLayerRename}
            onPosterCanvasSizeChange={commands.handlePosterCanvasSizeChange}
            onProjectFieldChange={commands.handleProjectFieldChange}
            onRemoveLayer={commands.handleRemoveLayer}
            onToggleLayerVisibility={commands.handleToggleLayerVisibility}
            project={state.project}
            selectedElements={selectedElements}
            user={session?.user ?? null}
          />
        </div>
      </div>

      {hasPlusPlan ? (
        <BuyCreditsModal insufficient={buyCreditsInsufficient} onOpenChange={setBuyCreditsOpen} open={buyCreditsOpen} />
      ) : null}

      <ProjectsPlusUpgradeDialog
        onOpenChange={setProjectsPlusUpgradeOpen}
        open={projectsPlusUpgradeOpen}
        source="editor_duplicate"
      />

      <ProjectsPlusUpgradeDialog
        onOpenChange={setExportPdfPlusUpgradeOpen}
        open={exportPdfPlusUpgradeOpen}
        source="editor_export_pdf"
        variant="upgrade"
      />
    </div>
  );
};
