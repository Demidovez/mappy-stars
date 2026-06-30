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
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { usePlusCheckout } from "@/shared/hooks/usePlusCheckout";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { ProjectsPlusUpgradeDialog } from "@/widgets/page-projects/ProjectsPlusUpgradeDialog";

import { useEditorAutosave } from "./hooks/useEditorAutosave";
import { useEditorCommands } from "./hooks/useEditorCommands";
import { useEditorHistory } from "./hooks/useEditorHistory";
import { useEditorKeyboardShortcuts } from "./hooks/useEditorKeyboardShortcuts";
import { useEditorLayoutMode } from "./hooks/useEditorLayoutMode";
import { useEditorSelection } from "./hooks/useEditorSelection";
import { useMapRingFrameEditor } from "./hooks/useMapRingFrameEditor";
import { useProjectActions } from "./hooks/useProjectActions";
import { useProjectSave } from "./hooks/useProjectSave";
import { useStarMapRasterRefresh } from "./hooks/useStarMapRasterRefresh";
import { type EditorLayoutSharedProps } from "./layout/editor-layout-types";
import { EditorDesktopLayout } from "./layout/EditorDesktopLayout";
import { EditorMobileLayout } from "./layout/EditorMobileLayout";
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
  const { isMobile } = useEditorLayoutMode();

  useLayoutEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const { t, locale } = useLocale();
  const { save, isSaving } = useSaveProject(guestToken);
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

  useDocumentTitle(state.project.name);

  const selectedElements = useMemo(() => getSelectedElements(state), [state]);
  const hasUndoRedo = canUndo || canRedo;

  const layoutProps = useMemo((): EditorLayoutSharedProps => {
    return {
      canvas: {
        canRedo,
        canUndo,
        historyHudVisible: hasUndoRedo,
        isAuthenticated: Boolean(session),
        layerOrderDragActiveId,
        layerOrderDragPreview: isMobile ? false : layerOrderDragPreview,
        layerOrderPreviewElements: isMobile ? null : layerOrderPreviewElements,
        onCanvasElementDragEnd: autosave.onCanvasElementDragEnd,
        onCanvasElementDragStart: autosave.onCanvasElementDragStart,
        onMarqueeSelect: selection.handleMarqueeSelect,
        onMoveElements: commands.handleMoveElements,
        onMoveGestureStart: history.onMoveGestureStart,
        onRedo: redo,
        onRemoveSelected: commands.handleRemoveSelected,
        onRevealCanvasSelectionRequestHandled: selection.handleRevealCanvasSelectionRequestHandled,
        onSelect: selection.handleCanvasSelect,
        onStarMapResize: rasterRefresh.onStarMapResize,
        onStarMapResizeGestureEnd: rasterRefresh.onStarMapResizeGestureEnd,
        onUndo: undo,
        project: state.project,
        revealCanvasSelectionRequest: selection.revealCanvasSelectionRequest,
        selectedElementIds: state.selectedElementIds,
      },
      elements: state.project.config.elements,
      isAuthenticated: Boolean(session),
      isExporting,
      isMobile,
      layerRename,
      mapRingFrameEditor,
      project: state.project,
      saveFooterPending: autosave.autosaveFooterVisible || isSaving,
      selectedElementIds: state.selectedElementIds,
      selectedElements,
      setLayerRename,
      user: session?.user ?? null,
      revealLayerListRequest: selection.revealLayerListRequest,
      onAdd: commands.handleAddElement,
      onBuyCredits: openBuyCredits,
      onClearSelection: selection.handleClearSelection,
      onColorPickerDismiss: autosave.handleInspectorColorPickerDismiss,
      onColorPickerOpen: autosave.handleInspectorColorPickerOpen,
      onConfigChange: commands.handleConfigChange,
      onDuplicateLayer: commands.handleDuplicateLayer,
      onDuplicateProject: projectActions.handleDuplicateProject,
      onElementChange: commands.handleElementChange,
      onExportPdf: projectActions.handleExportPdf,
      onExportPng: projectActions.handleExportPng,
      onLayerOrderDragActiveIdChange: setLayerOrderDragActiveId,
      onLayerOrderDragChange: isMobile ? undefined : setLayerOrderDragPreview,
      onLayerOrderPreviewChange: isMobile ? undefined : setLayerOrderPreviewElements,
      onMapRingFrameEditorChange: setMapRingFrameEditor,
      onMoveLayerOrder: commands.handleMoveLayerOrder,
      onOpenLayerRename: setLayerRename,
      onBackgroundFieldChange: commands.handleBackgroundFieldChange,
      onPosterCanvasSizeChange: commands.handlePosterCanvasSizeChange,
      onProjectMetaPatched: commands.handleProjectMetaPatched,
      onRemoveLayer: commands.handleRemoveLayer,
      onRenameLayer: commands.handleRenameLayer,
      onRevealLayerListRequestHandled: selection.handleRevealLayerListRequestHandled,
      onSelectLayer: selection.handleLayerSelect,
      onToggleLayerVisibility: commands.handleToggleLayerVisibility,
    };
  }, [
    autosave,
    canRedo,
    canUndo,
    commands,
    hasUndoRedo,
    history,
    isExporting,
    isMobile,
    isSaving,
    layerOrderDragActiveId,
    layerOrderDragPreview,
    layerOrderPreviewElements,
    layerRename,
    mapRingFrameEditor,
    openBuyCredits,
    projectActions,
    rasterRefresh,
    redo,
    selection,
    selectedElements,
    session,
    state.project,
    state.selectedElementIds,
    undo,
    setMapRingFrameEditor,
  ]);

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden bg-background text-foreground transition-colors duration-200",
      )}
    >
      {isMobile ? <EditorMobileLayout {...layoutProps} /> : <EditorDesktopLayout {...layoutProps} />}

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
