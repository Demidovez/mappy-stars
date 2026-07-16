import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import {
  createInitialEditorState,
  type EditorAction,
  type EditorElement,
  type EditorProject,
  editorReducer,
  type EditorState,
  getSelectedElements,
} from "@/entities/project";
import { useAuth } from "@/entities/user";
import { useExportPoster, useSaveProject } from "@/features/save-project";
import { useDocumentTitle } from "@/shared/hooks/useDocumentTitle";
import { usePlusCheckout } from "@/shared/hooks/usePlusCheckout";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { registerEditorNavigationSave } from "@/shared/lib/editor-navigation-save";
import { type ExportFormat } from "@/shared/lib/export-credit-pricing";
import { queryKeys } from "@/shared/lib/query-keys";
import { syncAuthUserProjectsListFromEditor } from "@/shared/lib/sync-auth-user-projects-list";
import { cn } from "@/shared/lib/utils";
import { ProjectsPlusUpgradeDialog } from "@/widgets/page-projects/ProjectsPlusUpgradeDialog";

import { useBeforeUnloadWarning } from "./hooks/useBeforeUnloadWarning";
import { useEditorAutosave } from "./hooks/useEditorAutosave";
import { useEditorCommands } from "./hooks/useEditorCommands";
import { useEditorHistory } from "./hooks/useEditorHistory";
import { useEditorKeyboardShortcuts } from "./hooks/useEditorKeyboardShortcuts";
import { useEditorLayoutMode } from "./hooks/useEditorLayoutMode";
import { useEditorSelection } from "./hooks/useEditorSelection";
import { useProjectActions } from "./hooks/useProjectActions";
import { useProjectSave } from "./hooks/useProjectSave";
import { useStarMapRasterRefresh } from "./hooks/useStarMapRasterRefresh";
import { ExportCreditInspectorNavigationProvider } from "./inspector/ExportCreditInspectorNavigationProvider";
import { ExportReuseProvider } from "./inspector/ExportReuseProvider";
import {
  type ExportCreditInspectorFeature,
  findCanvasFrameNineSliceElementId,
  findCustomShapeDividerElementId,
  findStarMapCustomFrameElementId,
} from "./inspector/inspector-section-targets";
import { InspectorDropdownSessionProvider } from "./inspector/ui/InspectorDropdownSessionProvider";
import { type EditorLayoutSharedProps } from "./layout/editor-layout-types";
import { EditorDesktopLayout } from "./layout/EditorDesktopLayout";
import { EditorMobileLayout } from "./layout/EditorMobileLayout";
import { BuyCreditsModal } from "./ui/BuyCreditsModal";

function projectExportContentKey(project: EditorProject): string | undefined {
  return project.exportContentSignature ?? project.updatedAt;
}

function exportRevisionSeedKey(project: EditorProject): string {
  return [
    project.id,
    project.exportContentSignature ?? "",
    project.updatedAt ?? "",
    (project.reusableExportFormats ?? []).join(","),
  ].join("\0");
}

function seedExportedRevisions(project: EditorProject): Partial<Record<ExportFormat, string>> {
  const key = projectExportContentKey(project);

  if (!key || !project.reusableExportFormats?.length) {
    return {};
  }

  return Object.fromEntries(project.reusableExportFormats.map((format) => [format, key]));
}

interface EditorShellProps {
  initialProject: EditorProject;
  /** When set, editor saves use the guest API (no authenticated session). */
  guestToken?: null | string;
}

export const EditorShell = ({ initialProject, guestToken = null }: EditorShellProps) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session, refreshProfile } = useAuth();
  const sessionRef = useRef(session);
  const hasPlusPlan = userHasPlusPlan(session?.user.subscriptionTier);
  const { startPlusCheckout } = usePlusCheckout({ source: "editor" });
  const { isMobile } = useEditorLayoutMode();

  useLayoutEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const { save, isSaving } = useSaveProject(guestToken);
  const { exportPoster, isExporting } = useExportPoster(() => void refreshProfile());
  const [buyCreditsOpen, setBuyCreditsOpen] = useState(false);
  const [buyCreditsInsufficient, setBuyCreditsInsufficient] = useState(false);
  const [projectsPlusUpgradeOpen, setProjectsPlusUpgradeOpen] = useState(false);

  // Content signature (or updatedAt fallback) at which each format was exported this session.
  // Seeded from server reusableExportFormats on load; updated after each successful export.
  const [exportedRevisions, setExportedRevisions] = useState<Partial<Record<ExportFormat, string>>>(() =>
    seedExportedRevisions(initialProject),
  );

  const [trackedExportRevisionSeedKey, setTrackedExportRevisionSeedKey] = useState(() =>
    exportRevisionSeedKey(initialProject),
  );

  const nextExportRevisionSeedKey = exportRevisionSeedKey(initialProject);

  if (trackedExportRevisionSeedKey !== nextExportRevisionSeedKey) {
    setTrackedExportRevisionSeedKey(nextExportRevisionSeedKey);
    setExportedRevisions(seedExportedRevisions(initialProject));
  }

  const handleExportSucceeded = useCallback((format: ExportFormat, exportContentKey: string | undefined) => {
    if (!exportContentKey) {
      return;
    }

    setExportedRevisions((prev) => ({ ...prev, [format]: exportContentKey }));
  }, []);

  const openBuyCreditsInsufficient = useCallback(() => {
    if (!hasPlusPlan) {
      void startPlusCheckout();

      return;
    }

    setBuyCreditsInsufficient(true);
    setBuyCreditsOpen(true);
  }, [hasPlusPlan, startPlusCheckout]);

  const openBuyCredits = useCallback(() => {
    setBuyCreditsInsufficient(false);
    setBuyCreditsOpen(true);
  }, []);

  const openProjectsPlusUpgrade = useCallback(() => {
    setProjectsPlusUpgradeOpen(true);
  }, []);

  const [state, setState] = useState(() => createInitialEditorState(initialProject));
  const stateRef = useRef(state);
  const loadedProjectIdRef = useRef(initialProject.id);
  const syncedProjectsListIdRef = useRef<null | string>(null);

  const handleProjectSaved = useCallback(
    (savedProject: EditorProject) => {
      const scopeKey = session?.user.id ?? `guest:${guestToken ?? ""}`;

      queryClient.setQueryData(queryKeys.editorState(initialProject.id, scopeKey), savedProject);

      if (guestToken) {
        queryClient.setQueryData(queryKeys.guestProjectList(initialProject.id), savedProject);

        return;
      }

      if (!session?.user.id) {
        return;
      }

      syncAuthUserProjectsListFromEditor(queryClient, session.user.id, savedProject);
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects(session.user.id) });
    },
    [guestToken, initialProject.id, queryClient, session],
  );

  // Register the opened project in the list cache once per project id (and when auth hydrates).
  // initialProject is in deps for exhaustive-deps; the ref skips re-sync when the parent passes
  // a new object reference for the same id after saves (handleProjectSaved owns fresher data).
  useEffect(() => {
    if (guestToken || !session?.user.id) {
      return;
    }

    if (syncedProjectsListIdRef.current === initialProject.id) {
      return;
    }

    syncedProjectsListIdRef.current = initialProject.id;
    syncAuthUserProjectsListFromEditor(queryClient, session.user.id, initialProject);
  }, [guestToken, initialProject, queryClient, session?.user.id]);

  // Commit an already-computed snapshot to stateRef + React in one place.
  const commitState = useCallback((next: EditorState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  // Apply the reducer once against stateRef and commit the computed snapshot to React.
  // Re-dispatching the action through useReducer would re-apply it to a stale React tree
  // after async saves (autosave / flushSave), which can resurrect isDirty and loop PUTs.
  const dispatchRaw = useCallback(
    (action: EditorAction) => {
      commitState(editorReducer(stateRef.current, action));
    },
    [commitState],
  );

  // Warn before closing the tab with unsaved edits (H16 tail).
  useBeforeUnloadWarning(state.isDirty);

  const [layerOrderDragPreview, setLayerOrderDragPreview] = useState(false);
  const [layerOrderPreviewElements, setLayerOrderPreviewElements] = useState<EditorElement[] | null>(null);
  const [layerOrderDragActiveId, setLayerOrderDragActiveId] = useState<null | string>(null);

  const [layerRename, setLayerRename] = useState<null | {
    draft: string;
    elementId: string;
  }>(null);

  const history = useEditorHistory({ stateRef, dispatchRaw, commitState });
  const { dispatchWithHistory, undo, redo, canUndo, canRedo } = history;

  const { flushSaveHolderRef, pendingStarMapRasterRefreshRef, saveInFlightRef } = useProjectSave({
    projectId: initialProject.id,
    stateRef,
    sessionRef,
    dispatchRaw,
    save,
    onProjectSaved: handleProjectSaved,
  });

  const autosave = useEditorAutosave({ state, stateRef, flushSaveHolderRef, saveInFlightRef });

  useEffect(() => {
    return registerEditorNavigationSave(async () => {
      if (stateRef.current.isDirty) {
        await flushSaveHolderRef.current.fn(stateRef.current.project, true);
      }
    });
  }, [flushSaveHolderRef]);

  const rasterRefresh = useStarMapRasterRefresh({
    state,
    stateRef,
    sessionRef,
    dispatchRaw,
    pendingStarMapRasterRefreshRef,
  });

  const selection = useEditorSelection({ stateRef, dispatchWithHistory });
  const commands = useEditorCommands({ stateRef, dispatchWithHistory });

  const projectActions = useProjectActions({
    stateRef,
    flushSaveHolderRef,
    session,
    router,
    exportPoster,
    onInsufficientCredits: openBuyCreditsInsufficient,
    onProjectQuotaExceeded: openProjectsPlusUpgrade,
    onExportSucceeded: handleExportSucceeded,
  });

  useEditorKeyboardShortcuts({
    stateRef,
    dispatchWithHistory,
    onMoveGestureStart: history.onMoveGestureStart,
    undo,
    redo,
    hasPast: history.hasPast,
    hasFuture: history.hasFuture,
  });

  useEffect(() => {
    if (loadedProjectIdRef.current === initialProject.id) {
      return;
    }

    loadedProjectIdRef.current = initialProject.id;
    dispatchWithHistory({ type: "load", project: initialProject });
  }, [initialProject, dispatchWithHistory]);

  useDocumentTitle(state.project.name);

  const selectedElements = useMemo(() => getSelectedElements(state), [state]);
  const hasUndoRedo = canUndo || canRedo;

  const navigateToExportCreditFeature = useCallback(
    (feature: ExportCreditInspectorFeature) => {
      if (feature === "poster-size") {
        selection.handleClearSelection();
        selection.requestRevealInspectorSection({ sectionId: "poster-size" });

        return;
      }

      const elementId =
        feature === "canvas-frame-nine-slice"
          ? findCanvasFrameNineSliceElementId(state.project.config.elements)
          : feature === "star-map-custom-frame"
            ? findStarMapCustomFrameElementId(state.project.config.elements)
            : findCustomShapeDividerElementId(state.project.config.elements);

      if (elementId === null) {
        return;
      }

      selection.handleLayerSelect(elementId, false);
      selection.requestRevealInspectorSection({
        elementId,
        sectionId: feature === "star-map-custom-frame" ? "star-map-frame" : "layer-settings",
      });
    },
    [selection, state.project.config.elements],
  );

  // A format is free to re-download only while the project is clean and still matches the
  // export content signature (server metadata + exports completed this session).
  const freeReexportFormats = useMemo<ExportFormat[]>(() => {
    const exportContentKey = projectExportContentKey(state.project);

    if (!exportContentKey || state.isDirty) {
      return [];
    }

    const formats = new Set<ExportFormat>();

    for (const format of state.project.reusableExportFormats ?? []) {
      formats.add(format);
    }

    for (const format of ["png", "pdf"] as const) {
      if (exportedRevisions[format] === exportContentKey) {
        formats.add(format);
      }
    }

    return (["png", "pdf"] as const).filter((format) => formats.has(format));
  }, [state.project, state.isDirty, exportedRevisions]);

  const layoutProps = useMemo((): EditorLayoutSharedProps => {
    return {
      canvas: {
        canRedo,
        canUndo,
        guestToken,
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
      project: state.project,
      saveFooterPending: autosave.autosaveFooterVisible || isSaving,
      selectedElementIds: state.selectedElementIds,
      selectedElements,
      setLayerRename,
      user: session?.user ?? null,
      revealLayerListRequest: selection.revealLayerListRequest,
      revealInspectorSectionRequest: selection.revealInspectorSectionRequest,
      onAdd: commands.handleAddElement,
      onBuyCredits: openBuyCredits,
      onClearSelection: selection.handleClearSelection,
      onColorPickerDismiss: autosave.handleInspectorColorPickerDismiss,
      onColorPickerOpen: autosave.handleInspectorColorPickerOpen,
      onFontFamilyDismiss: autosave.handleInspectorFontFamilyDismiss,
      onFontFamilyOpen: autosave.handleInspectorFontFamilyOpen,
      onConfigChange: commands.handleConfigChange,
      onDuplicateLayer: commands.handleDuplicateLayer,
      onDuplicateProject: projectActions.handleDuplicateProject,
      onElementChange: commands.handleElementChange,
      onExportPdf: projectActions.handleExportPdf,
      onExportPng: projectActions.handleExportPng,
      onLayerOrderDragActiveIdChange: setLayerOrderDragActiveId,
      onLayerOrderDragChange: isMobile ? undefined : setLayerOrderDragPreview,
      onLayerOrderPreviewChange: isMobile ? undefined : setLayerOrderPreviewElements,
      onMoveLayerOrder: commands.handleMoveLayerOrder,
      onOpenLayerRename: setLayerRename,
      onBackgroundFieldChange: commands.handleBackgroundFieldChange,
      onPosterCanvasSizeChange: commands.handlePosterCanvasSizeChange,
      onProjectMetaPatched: commands.handleProjectMetaPatched,
      onRemoveLayer: commands.handleRemoveLayer,
      onRenameLayer: commands.handleRenameLayer,
      onRevealLayerListRequestHandled: selection.handleRevealLayerListRequestHandled,
      onRevealInspectorSectionRequestHandled: selection.handleRevealInspectorSectionRequestHandled,
      onSelectLayer: selection.handleLayerSelect,
      onToggleLayerVisibility: commands.handleToggleLayerVisibility,
    };
  }, [
    autosave,
    canRedo,
    canUndo,
    commands,
    guestToken,
    hasUndoRedo,
    history,
    isExporting,
    isMobile,
    isSaving,
    layerOrderDragActiveId,
    layerOrderDragPreview,
    layerOrderPreviewElements,
    layerRename,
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
  ]);

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden bg-background text-foreground transition-colors duration-200",
      )}
    >
      <ExportReuseProvider freeReexportFormats={freeReexportFormats}>
        <ExportCreditInspectorNavigationProvider navigateToExportCreditFeature={navigateToExportCreditFeature}>
          <InspectorDropdownSessionProvider>
            {isMobile ? <EditorMobileLayout {...layoutProps} /> : <EditorDesktopLayout {...layoutProps} />}
          </InspectorDropdownSessionProvider>
        </ExportCreditInspectorNavigationProvider>
      </ExportReuseProvider>

      {hasPlusPlan ? (
        <BuyCreditsModal insufficient={buyCreditsInsufficient} onOpenChange={setBuyCreditsOpen} open={buyCreditsOpen} />
      ) : null}

      <ProjectsPlusUpgradeDialog
        onOpenChange={setProjectsPlusUpgradeOpen}
        open={projectsPlusUpgradeOpen}
        source="editor_duplicate"
      />
    </div>
  );
};
