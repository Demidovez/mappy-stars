import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

import {
  createInitialEditorState,
  editorReducer,
  getSelectedElements,
  nextDuplicateElementName,
  type EditorAction,
  type EditorProject,
  type ElementType,
} from "@/entities/project";
import { useAuth } from "@/entities/user";
import { useSaveProject, useExportPoster } from "@/features/save-project";
import { duplicateEditorProject, normalizeStarMapConfig } from "@/shared/api";
import { getEditorAutosaveDebounceMs } from "@/shared/lib/editor-autosave";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

import { CanvasStage } from "./canvas-stage";
import { ElementTreePanel } from "./element-tree-panel";
import { InspectorPanel } from "./inspector-panel";

interface EditorShellProps {
  initialProject: EditorProject;
}

const MERGE_HISTORY_MS = 450;

interface HistorySnapshot {
  project: EditorProject;
  selectedElementIds: string[];
}

type FlushSaveFn = (
  project: EditorProject,
  silent: boolean,
) => Promise<EditorProject>;

export function EditorShell({ initialProject }: EditorShellProps) {
  const router = useRouter();
  const { session, logout } = useAuth();
  const { t, locale, setLocale } = useLocale();
  const { save, isSaving } = useSaveProject();
  const saveRef = useRef(save);
  const { exportPoster, isExporting } = useExportPoster();

  const [state, dispatchRaw] = useReducer(
    editorReducer,
    createInitialEditorState(initialProject),
  );

  const pastRef = useRef<HistorySnapshot[]>([]);
  const futureRef = useRef<HistorySnapshot[]>([]);
  const mergeCoalesceUntilRef = useRef(0);
  const [historyTick, setHistoryTick] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const revealLayerListSeqRef = useRef(0);
  const [revealLayerListRequest, setRevealLayerListRequest] = useState<{
    elementId: string;
    requestId: number;
  } | null>(null);

  const stateRef = useRef(state);

  const saveErrorToastIdRef = useRef<number | null>(null);
  const saveErrorToastSeqRef = useRef(0);

  /** While true, autosave debounce is not reset by `moveElements` / project churn. */
  const canvasElementDragActiveRef = useRef(false);
  const [canvasElementDragActive, setCanvasElementDragActive] = useState(false);
  const [canvasDragCommitSeq, setCanvasDragCommitSeq] = useState(0);
  const autosaveTimerRef = useRef<number | null>(null);

  const [mapRingFrameEditor, setMapRingFrameEditor] = useState<{
    elementId: string;
    frameId: string;
  } | null>(null);

  useEffect(() => {
    if (state.selectedElementIds.length !== 1) {
      setMapRingFrameEditor(null);
      return;
    }
    const selId = state.selectedElementIds[0];
    if (mapRingFrameEditor && mapRingFrameEditor.elementId !== selId) {
      setMapRingFrameEditor(null);
    }
  }, [state.selectedElementIds, mapRingFrameEditor]);

  useEffect(() => {
    if (!mapRingFrameEditor) {
      return;
    }
    const el = state.project.elements.find(
      (e) => e.id === mapRingFrameEditor.elementId,
    );
    if (!el || el.type !== "star-map") {
      setMapRingFrameEditor(null);
      return;
    }
    const frames = normalizeStarMapConfig(el.config).mapRingFrames;
    if (!frames.some((f) => f.id === mapRingFrameEditor.frameId)) {
      setMapRingFrameEditor(null);
    }
  }, [state.project.elements, mapRingFrameEditor]);

  const flushSaveHolderRef = useRef<{ fn: FlushSaveFn }>({
    fn: async () => {
      throw new Error("flushSave not initialized");
    },
  });

  const dismissSaveErrorToast = useCallback(() => {
    const id = saveErrorToastIdRef.current;
    if (id != null) {
      toast.dismiss(id);
      saveErrorToastIdRef.current = null;
    }
  }, []);

  const autosaveDebounceMs = useMemo(() => getEditorAutosaveDebounceMs(), []);

  const clearAutosaveTimer = useCallback(() => {
    if (autosaveTimerRef.current != null) {
      window.clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
  }, []);

  /** Starts / resets the debounced autosave timer (ref-based; safe from canvas callbacks). */
  const scheduleAutosaveDebounced = useCallback(() => {
    if (!stateRef.current.isDirty) {
      return;
    }
    if (canvasElementDragActiveRef.current) {
      return;
    }
    clearAutosaveTimer();
    autosaveTimerRef.current = window.setTimeout(() => {
      autosaveTimerRef.current = null;
      void (async () => {
        if (!stateRef.current.isDirty) {
          return;
        }
        while (canvasElementDragActiveRef.current) {
          await new Promise<void>((resolve) => {
            window.setTimeout(resolve, 50);
          });
          if (!stateRef.current.isDirty) {
            return;
          }
        }
        try {
          await flushSaveHolderRef.current.fn(stateRef.current.project, true);
        } catch {
          // Error state is set inside flushSave
        }
      })();
    }, autosaveDebounceMs);
  }, [autosaveDebounceMs, clearAutosaveTimer]);

  const selectedElements = useMemo(() => getSelectedElements(state), [state]);

  void historyTick;
  /* eslint-disable react-hooks/refs -- stacks are ref-backed; historyTick forces re-render when stack lengths change */
  const canUndo = pastRef.current.length > 0;
  const canRedo = futureRef.current.length > 0;
  /* eslint-enable react-hooks/refs */
  const hasUndoRedo = canUndo || canRedo;

  useEffect(() => {
    document.title = `${state.project.name} | Mappy-Stars`;
  }, [state.project.name]);

  const dispatchWithHistory = useCallback((action: EditorAction) => {
    if (
      action.type === "restoreSnapshot" ||
      action.type === "syncProjectFromServer"
    ) {
      dispatchRaw(action);
      return;
    }
    if (action.type === "load") {
      pastRef.current = [];
      futureRef.current = [];
      setHistoryTick((n) => n + 1);
      dispatchRaw(action);
      return;
    }
    if (action.type === "setSelection" || action.type === "markSaved") {
      dispatchRaw(action);
      return;
    }

    const recordsHistory =
      action.type === "setProjectField" ||
      action.type === "addElement" ||
      action.type === "duplicateElement" ||
      action.type === "removeElement" ||
      action.type === "removeElements" ||
      action.type === "updateElement" ||
      action.type === "updateConfig" ||
      action.type === "moveElement" ||
      action.type === "moveElements" ||
      action.type === "reorderElement" ||
      action.type === "patchProjectMeta";

    if (recordsHistory) {
      let shouldPush = true;
      if (action.type === "moveElement" || action.type === "moveElements") {
        shouldPush = false;
      } else if (
        action.type === "updateElement" ||
        action.type === "updateConfig" ||
        action.type === "setProjectField"
      ) {
        const now = Date.now();
        if (now < mergeCoalesceUntilRef.current) {
          shouldPush = false;
        } else {
          mergeCoalesceUntilRef.current = now + MERGE_HISTORY_MS;
        }
      }

      if (shouldPush) {
        const s = stateRef.current;
        pastRef.current.push({
          project: structuredClone(s.project),
          selectedElementIds: [...s.selectedElementIds],
        });
        futureRef.current = [];
        setHistoryTick((n) => n + 1);
      }
    }

    dispatchRaw(action);
  }, []);

  const undo = useCallback(() => {
    if (pastRef.current.length === 0) {
      return;
    }
    const prev = pastRef.current.pop();
    if (prev == null) {
      return;
    }
    const s = stateRef.current;
    futureRef.current.push({
      project: structuredClone(s.project),
      selectedElementIds: [...s.selectedElementIds],
    });
    dispatchRaw({
      type: "restoreSnapshot",
      project: prev.project,
      selectedElementIds: prev.selectedElementIds,
    });
    setHistoryTick((n) => n + 1);
  }, []);

  const redo = useCallback(() => {
    if (futureRef.current.length === 0) {
      return;
    }
    const next = futureRef.current.pop();
    if (next == null) {
      return;
    }
    const s = stateRef.current;
    pastRef.current.push({
      project: structuredClone(s.project),
      selectedElementIds: [...s.selectedElementIds],
    });
    dispatchRaw({
      type: "restoreSnapshot",
      project: next.project,
      selectedElementIds: next.selectedElementIds,
    });
    setHistoryTick((n) => n + 1);
  }, []);

  const onMoveGestureStart = useCallback(() => {
    const s = stateRef.current;
    pastRef.current.push({
      project: structuredClone(s.project),
      selectedElementIds: [...s.selectedElementIds],
    });
    futureRef.current = [];
    mergeCoalesceUntilRef.current = 0;
    setHistoryTick((n) => n + 1);
  }, []);

  const onCanvasElementDragStart = useCallback(() => {
    canvasElementDragActiveRef.current = true;
    setCanvasElementDragActive(true);
  }, []);

  /**
   * @param scheduleAutosave — `false` for cancel / lost capture / leave edge cases only (no debounce kick).
   */
  const onCanvasElementDragEnd = useCallback(
    (scheduleAutosave: boolean) => {
      canvasElementDragActiveRef.current = false;
      setCanvasElementDragActive(false);
      if (scheduleAutosave) {
        setCanvasDragCommitSeq((n) => n + 1);
        queueMicrotask(() => {
          scheduleAutosaveDebounced();
        });
      }
    },
    [scheduleAutosaveDebounced],
  );

  useEffect(() => {
    pastRef.current = [];
    futureRef.current = [];
    setHistoryTick((n) => n + 1);
    dispatchRaw({ type: "load", project: initialProject });
  }, [initialProject]);

  const flushSave = async (project: EditorProject, silent: boolean) => {
    if (!silent) {
      setFeedback(null);
    }
    try {
      const saved = await saveRef.current(project);
      const selIds = stateRef.current.selectedElementIds;
      const idSet = new Set(saved.elements.map((e) => e.id));
      const restored = selIds.filter((id) => idSet.has(id));
      dispatchRaw({
        type: "syncProjectFromServer",
        project: saved,
        selectedElementIds: restored,
      });
      if (!silent) {
        setFeedback(t("saveSuccess"));
      }
      dismissSaveErrorToast();
      return saved;
    } catch (saveError) {
      const message =
        saveError instanceof Error ? saveError.message : "Save failed";
      dismissSaveErrorToast();
      const toastId = ++saveErrorToastSeqRef.current;
      saveErrorToastIdRef.current = toastId;
      toast.error(t("saveErrorToastTitle"), {
        id: toastId,
        description: message,
        duration: Number.POSITIVE_INFINITY,
        action: {
          label: t("retry"),
          onClick: (event) => {
            event.preventDefault();
            dismissSaveErrorToast();
            void (async () => {
              const latest = stateRef.current;
              if (!latest.isDirty) {
                return;
              }
              try {
                await flushSaveHolderRef.current.fn(latest.project, true);
              } catch {
                /* new error toast from flushSave */
              }
            })();
          },
        },
      });
      throw saveError;
    }
  };

  useEffect(() => {
    saveRef.current = save;
    stateRef.current = state;
    flushSaveHolderRef.current.fn = flushSave;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) {
        return;
      }
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }
      if (
        target.closest(
          "input, textarea, select, [contenteditable='true'], [role='dialog']",
        )
      ) {
        return;
      }

      const mod = event.metaKey || event.ctrlKey;
      if (mod && (event.key === "z" || event.key === "Z")) {
        if (event.shiftKey) {
          if (futureRef.current.length > 0) {
            event.preventDefault();
            redo();
          }
        } else if (pastRef.current.length > 0) {
          event.preventDefault();
          undo();
        }
        return;
      }
      if (event.key === "y" && event.ctrlKey && !event.metaKey) {
        if (futureRef.current.length > 0) {
          event.preventDefault();
          redo();
        }
        return;
      }

      const selectedIds = stateRef.current.selectedElementIds;

      if (event.key === "Escape") {
        if (selectedIds.length === 0) {
          return;
        }
        event.preventDefault();
        dispatchWithHistory({ type: "setSelection", elementIds: [] });
        return;
      }

      if (event.key === "Delete" || event.key === "Backspace") {
        if (selectedIds.length === 0) {
          return;
        }
        event.preventDefault();
        dispatchWithHistory({
          type: "removeElements",
          elementIds: selectedIds,
        });
        return;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dispatchWithHistory, redo, undo]);

  useEffect(() => {
    if (!state.isDirty) {
      clearAutosaveTimer();
      return;
    }

    if (canvasElementDragActiveRef.current) {
      return;
    }

    scheduleAutosaveDebounced();

    return () => {
      if (canvasElementDragActiveRef.current) {
        return;
      }
      clearAutosaveTimer();
    };
  }, [
    state.project,
    state.isDirty,
    autosaveDebounceMs,
    canvasDragCommitSeq,
    clearAutosaveTimer,
    scheduleAutosaveDebounced,
  ]);

  const applySelection = useCallback(
    (elementIds: string[], revealLayerId: string | null) => {
      dispatchWithHistory({ type: "setSelection", elementIds });
      if (revealLayerId != null) {
        revealLayerListSeqRef.current += 1;
        setRevealLayerListRequest({
          elementId: revealLayerId,
          requestId: revealLayerListSeqRef.current,
        });
      }
    },
    [dispatchWithHistory],
  );

  const handleLayerSelect = useCallback(
    (elementId: string, additive: boolean) => {
      if (!additive) {
        applySelection([elementId], elementId);
        return;
      }
      const cur = stateRef.current.selectedElementIds;
      const next = new Set(cur);
      if (next.has(elementId)) {
        next.delete(elementId);
      } else {
        next.add(elementId);
      }
      applySelection([...next], null);
    },
    [applySelection],
  );

  const handleCanvasSelect = useCallback(
    (elementId: string | null, additive = false) => {
      if (elementId === null) {
        dispatchWithHistory({ type: "setSelection", elementIds: [] });
        return;
      }
      if (!additive) {
        applySelection([elementId], elementId);
        return;
      }
      const cur = stateRef.current.selectedElementIds;
      const next = new Set(cur);
      if (next.has(elementId)) {
        next.delete(elementId);
      } else {
        next.add(elementId);
      }
      applySelection([...next], null);
    },
    [applySelection, dispatchWithHistory],
  );

  const handleMarqueeSelect = useCallback(
    (
      elementIds: readonly string[],
      additive: boolean,
      additiveMergeBase?: readonly string[] | null,
    ) => {
      const ids = [...elementIds];
      if (additive) {
        const base =
          additiveMergeBase != null
            ? additiveMergeBase
            : stateRef.current.selectedElementIds;
        const next = new Set(base);
        for (const id of ids) {
          next.add(id);
        }
        applySelection([...next], null);
        return;
      }
      applySelection(ids, ids[0] ?? null);
    },
    [applySelection],
  );

  const handleRevealLayerListRequestHandled = useCallback(() => {
    setRevealLayerListRequest(null);
  }, []);

  const handleDuplicateLayer = useCallback(
    (elementId: string) => {
      const el = stateRef.current.project.elements.find(
        (e) => e.id === elementId,
      );
      if (!el) {
        return;
      }
      dispatchWithHistory({
        type: "duplicateElement",
        elementId,
        name: nextDuplicateElementName(el.name),
      });
    },
    [dispatchWithHistory],
  );

  const handleDuplicateProject = useCallback(async () => {
    if (!session) {
      return;
    }
    setError(null);
    setFeedback(null);
    try {
      let source = stateRef.current.project;
      if (stateRef.current.isDirty) {
        source = await flushSaveHolderRef.current.fn(source, true);
      }
      const copyLabel =
        locale === "ru" ? `Копия: ${source.name}` : `Copy of ${source.name}`;
      const duplicated = await duplicateEditorProject(source, copyLabel);
      router.push(`/projects/${duplicated.id}`);
    } catch (duplicateError) {
      const msg =
        duplicateError instanceof Error
          ? duplicateError.message
          : t("duplicateProjectFailed");
      setError(msg);
    }
  }, [locale, router, session, t]);

  const handleExport = async (format: "png" | "pdf") => {
    setError(null);
    setFeedback(null);

    try {
      let activeProject = state.project;

      if (state.isDirty) {
        activeProject = await flushSave(state.project, true);
      }

      await exportPoster(activeProject.id, format);
    } catch (exportError) {
      const msg =
        exportError instanceof Error ? exportError.message : "Export failed";
      if (!state.isDirty) {
        setError(msg);
      }
    }
  };

  return (
    <div
      className={cn(
        "flex h-dvh min-h-0 flex-col overflow-hidden bg-background text-foreground transition-colors duration-200",
      )}
    >
      <div
        className={cn(
          "grid min-h-0 flex-1 grid-cols-1 gap-0 xl:grid-cols-[300px_minmax(0,1fr)_320px] xl:grid-rows-1",
        )}
      >
        <div className="min-h-0 xl:h-full">
          <ElementTreePanel
            projectId={state.project.id}
            isAuthenticated={Boolean(session)}
            onProjectMetaPatched={(patch) =>
              dispatchWithHistory({ type: "patchProjectMeta", patch })
            }
            projectName={state.project.name}
            projectDescription={state.project.description}
            feedback={feedback}
            error={error}
            elements={state.project.elements}
            selectedElementIds={state.selectedElementIds}
            onSelect={handleLayerSelect}
            onAdd={(elementType: ElementType) =>
              dispatchWithHistory({
                type: "addElement",
                elementType,
                locale,
              })
            }
            onReorder={(elementId, direction) =>
              dispatchWithHistory({
                type: "reorderElement",
                elementId,
                direction,
              })
            }
            onRemove={(elementId) =>
              dispatchWithHistory({ type: "removeElement", elementId })
            }
            onDuplicateLayer={handleDuplicateLayer}
            onRenameLayer={(elementId, name) =>
              dispatchWithHistory({
                type: "updateElement",
                elementId,
                patch: { name },
              })
            }
            onToggleLayerVisibility={(elementId) => {
              const el = state.project.elements.find((e) => e.id === elementId);
              if (!el) {
                return;
              }
              const currentlyVisible = el.visible !== false;
              dispatchWithHistory({
                type: "updateElement",
                elementId,
                patch: { visible: !currentlyVisible },
              });
              if (
                currentlyVisible &&
                state.selectedElementIds.includes(elementId)
              ) {
                dispatchWithHistory({
                  type: "setSelection",
                  elementIds: state.selectedElementIds.filter(
                    (id) => id !== elementId,
                  ),
                });
              }
            }}
            revealLayerListRequest={revealLayerListRequest}
            onRevealLayerListRequestHandled={
              handleRevealLayerListRequestHandled
            }
            onDuplicateProject={handleDuplicateProject}
          />
        </div>

        <div className="flex min-h-0 min-w-0 flex-col xl:h-full">
          <div className="min-h-0 flex-1">
            <CanvasStage
              project={state.project}
              selectedElementIds={state.selectedElementIds}
              isAuthenticated={Boolean(session)}
              onSelect={handleCanvasSelect}
              onMarqueeSelect={handleMarqueeSelect}
              onMoveGestureStart={onMoveGestureStart}
              onCanvasElementDragStart={onCanvasElementDragStart}
              onCanvasElementDragEnd={onCanvasElementDragEnd}
              onMoveElements={(moves) =>
                dispatchWithHistory({ type: "moveElements", moves })
              }
              onRemoveSelected={() =>
                dispatchWithHistory({
                  type: "removeElements",
                  elementIds: state.selectedElementIds,
                })
              }
              historyHudVisible={hasUndoRedo}
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={undo}
              onRedo={redo}
            />
          </div>
        </div>

        <div className="min-h-0 xl:h-full">
          <InspectorPanel
            project={state.project}
            selectedElements={selectedElements}
            currentLocale={locale}
            onLocaleChange={setLocale}
            user={session?.user ?? null}
            onLogout={logout}
            saveFooterPending={
              (state.isDirty && !canvasElementDragActive) || isSaving
            }
            onExportPng={() => handleExport("png")}
            onExportPdf={() => handleExport("pdf")}
            isExporting={isExporting}
            onProjectFieldChange={(field, value) =>
              dispatchWithHistory({ type: "setProjectField", field, value })
            }
            onElementChange={(elementId, patch) =>
              dispatchWithHistory({ type: "updateElement", elementId, patch })
            }
            onConfigChange={(elementId, patch) =>
              dispatchWithHistory({ type: "updateConfig", elementId, patch })
            }
            mapRingFrameEditor={mapRingFrameEditor}
            onMapRingFrameEditorChange={setMapRingFrameEditor}
          />
        </div>
      </div>
    </div>
  );
}
