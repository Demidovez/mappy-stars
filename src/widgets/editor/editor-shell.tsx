import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import { toast } from "sonner";

import {
  createInitialEditorState,
  editorReducer,
  getSelectedElements,
  nextDuplicateElementName,
  type EditorAction,
  type EditorElement,
  type EditorProject,
  type ElementType,
  type StarMapElement,
} from "@/entities/project";
import { useAuth } from "@/entities/user";
import { useSaveProject, useExportPoster } from "@/features/save-project";
import { duplicateEditorProject, normalizeStarMapConfig, refreshProjectStarMapImage } from "@/shared/api";
import { EDITOR_AUTOSAVE_QUIET_MS, getEditorAutosavePersistDelayMs } from "@/shared/lib/editor-autosave";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

import { CanvasStage } from "./canvas-stage";
import { ElementTreePanel } from "./element-tree";
import { InspectorPanel } from "./inspector";

interface EditorShellProps {
  initialProject: EditorProject;
  /** When set, editor saves use the guest API (no authenticated session). */
  guestToken?: string | null;
}

const MERGE_HISTORY_MS = 450;
const STAR_MAP_CIRCLE_SIZE_DEBOUNCE_MS = 300;

const HISTORY_RECORDING_ACTION_TYPES = new Set<EditorAction["type"]>([
  "setProjectField",
  "setPosterCanvasSize",
  "addElement",
  "duplicateElement",
  "removeElement",
  "removeElements",
  "updateElement",
  "updateConfig",
  "moveElement",
  "moveElements",
  "moveElementLayerOrder",
  "patchProjectMeta",
]);

interface HistorySnapshot {
  project: EditorProject;
  selectedElementIds: string[];
}

type FlushSaveFn = (project: EditorProject, silent: boolean) => Promise<EditorProject>;

export function EditorShell({ initialProject, guestToken = null }: EditorShellProps) {
  const router = useRouter();
  const { session } = useAuth();
  const sessionRef = useRef(session);

  useLayoutEffect(() => {
    sessionRef.current = session;
  }, [session]);

  /** After debounced circle star-map size edits, refresh SVG on server once editor state is persisted. */
  const pendingStarMapRasterRefreshRef = useRef(false);
  const { t, locale } = useLocale();
  const { save, isSaving } = useSaveProject(guestToken);
  const saveRef = useRef(save);
  const { exportPoster, isExporting } = useExportPoster();
  const [state, dispatchRaw] = useReducer(editorReducer, createInitialEditorState(initialProject));
  const pastRef = useRef<HistorySnapshot[]>([]);
  const futureRef = useRef<HistorySnapshot[]>([]);
  const mergeCoalesceUntilRef = useRef(0);

  const [historyHud, setHistoryHud] = useState({
    canUndo: false,
    canRedo: false,
  });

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
  /** Incremented while a floating inspector color picker is open (live drag updates project). */
  const inspectorColorPickerAutosaveHoldRef = useRef(0);
  const [canvasDragCommitSeq, setCanvasDragCommitSeq] = useState(0);
  const autosaveQuietTimerRef = useRef<number | null>(null);
  const autosavePersistTimerRef = useRef<number | null>(null);
  /** Latest {@link scheduleAutosaveDebounced} for async retry (avoids TDZ / self-reference in the callback). */
  const scheduleAutosaveDebouncedRef = useRef<() => void>(() => {});
  const [autosaveFooterVisible, setAutosaveFooterVisible] = useState(false);
  const [layerOrderDragPreview, setLayerOrderDragPreview] = useState(false);
  const [layerOrderPreviewElements, setLayerOrderPreviewElements] = useState<EditorElement[] | null>(null);
  const [layerOrderDragActiveId, setLayerOrderDragActiveId] = useState<string | null>(null);

  const [mapRingFrameEditor, setMapRingFrameEditor] = useState<{
    elementId: string;
    frameId: string;
  } | null>(null);

  const [layerRename, setLayerRename] = useState<{
    elementId: string;
    draft: string;
  } | null>(null);

  useEffect(() => {
    if (state.selectedElementIds.length !== 1) {
      queueMicrotask(() => {
        setMapRingFrameEditor(null);
      });

      return;
    }

    const selId = state.selectedElementIds[0];

    if (mapRingFrameEditor && mapRingFrameEditor.elementId !== selId) {
      queueMicrotask(() => {
        setMapRingFrameEditor(null);
      });
    }
  }, [state.selectedElementIds, mapRingFrameEditor]);

  useEffect(() => {
    if (!mapRingFrameEditor) {
      return;
    }

    const el = state.project.elements.find((e) => e.id === mapRingFrameEditor.elementId);

    if (!el || el.type !== "star-map") {
      queueMicrotask(() => {
        setMapRingFrameEditor(null);
      });

      return;
    }

    const frames = normalizeStarMapConfig(el.config).mapRingFrames;

    if (!frames.some((f) => f.id === mapRingFrameEditor.frameId)) {
      queueMicrotask(() => {
        setMapRingFrameEditor(null);
      });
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

  const autosavePersistDelayMs = useMemo(() => getEditorAutosavePersistDelayMs(), []);

  const clearAutosaveTimers = useCallback(() => {
    if (autosaveQuietTimerRef.current != null) {
      window.clearTimeout(autosaveQuietTimerRef.current);
      autosaveQuietTimerRef.current = null;
    }

    if (autosavePersistTimerRef.current != null) {
      window.clearTimeout(autosavePersistTimerRef.current);
      autosavePersistTimerRef.current = null;
    }

    setAutosaveFooterVisible(false);
  }, []);

  const syncHistoryHud = useCallback(() => {
    setHistoryHud({
      canUndo: pastRef.current.length > 0,
      canRedo: futureRef.current.length > 0,
    });
  }, []);

  /**
   * Resets the two-phase autosave: {@link EDITOR_AUTOSAVE_QUIET_MS} without UI, then
   * persist countdown ({@link autosavePersistDelayMs}) with "Saving…" before the request.
   */
  const scheduleAutosaveDebounced = useCallback(() => {
    if (!stateRef.current.isDirty) {
      return;
    }

    if (canvasElementDragActiveRef.current) {
      return;
    }

    if (inspectorColorPickerAutosaveHoldRef.current > 0) {
      return;
    }

    clearAutosaveTimers();

    autosaveQuietTimerRef.current = window.setTimeout(() => {
      autosaveQuietTimerRef.current = null;

      if (!stateRef.current.isDirty) {
        return;
      }

      if (canvasElementDragActiveRef.current) {
        return;
      }

      if (inspectorColorPickerAutosaveHoldRef.current > 0) {
        return;
      }

      setAutosaveFooterVisible(true);

      autosavePersistTimerRef.current = window.setTimeout(() => {
        autosavePersistTimerRef.current = null;

        const persistAutosave = async () => {
          if (!stateRef.current.isDirty) {
            setAutosaveFooterVisible(false);

            return;
          }

          while (canvasElementDragActiveRef.current) {
            await new Promise<void>((resolve) => {
              window.setTimeout(resolve, 50);
            });

            if (!stateRef.current.isDirty) {
              setAutosaveFooterVisible(false);

              return;
            }
          }

          try {
            await flushSaveHolderRef.current.fn(stateRef.current.project, true);
          } catch {
            setAutosaveFooterVisible(false);
            queueMicrotask(() => {
              if (stateRef.current.isDirty) {
                scheduleAutosaveDebouncedRef.current();
              }
            });
          }
        };

        void persistAutosave();
      }, autosavePersistDelayMs);
    }, EDITOR_AUTOSAVE_QUIET_MS);
  }, [autosavePersistDelayMs, clearAutosaveTimers]);

  useLayoutEffect(() => {
    scheduleAutosaveDebouncedRef.current = scheduleAutosaveDebounced;
  }, [scheduleAutosaveDebounced]);

  const selectedElements = useMemo(() => getSelectedElements(state), [state]);

  const circleStarMapLayoutSig = useMemo(() => {
    return state.project.elements
      .filter((e): e is StarMapElement => e.type === "star-map" && normalizeStarMapConfig(e.config).shape === "circle")
      .map((e) => `${e.id}:${Math.round(e.width)}x${Math.round(e.height)}`)
      .sort()
      .join("|");
  }, [state.project.elements]);

  const starMapCircleSizeDebounceSkipRef = useRef(true);

  useEffect(() => {
    starMapCircleSizeDebounceSkipRef.current = true;
  }, [state.project.id]);

  useEffect(() => {
    if (starMapCircleSizeDebounceSkipRef.current) {
      starMapCircleSizeDebounceSkipRef.current = false;

      return;
    }

    const timer = window.setTimeout(() => {
      if (!sessionRef.current) {
        return;
      }

      const proj = stateRef.current.project;

      if (!stateRef.current.isDirty) {
        return;
      }

      const hasCircleStarMap = proj.elements.some(
        (e) => e.type === "star-map" && normalizeStarMapConfig(e.config).shape === "circle",
      );

      if (!hasCircleStarMap) {
        return;
      }

      // Do not call flushSave here — it skips the quiet period and "Saving…" footer.
      // Autosave is already scheduled by the project dirty effect; we only flag raster refresh.
      pendingStarMapRasterRefreshRef.current = true;
    }, STAR_MAP_CIRCLE_SIZE_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [circleStarMapLayoutSig]);

  const { canUndo, canRedo } = historyHud;
  const hasUndoRedo = canUndo || canRedo;

  useEffect(() => {
    document.title = `${state.project.name} | Mappy-Stars`;
  }, [state.project.name]);

  const dispatchWithHistory = useCallback(
    (action: EditorAction) => {
      if (action.type === "restoreSnapshot" || action.type === "syncProjectFromServer") {
        dispatchRaw(action);

        return;
      }

      if (action.type === "load") {
        pastRef.current = [];
        futureRef.current = [];
        syncHistoryHud();
        dispatchRaw(action);

        return;
      }

      if (action.type === "setSelection" || action.type === "markSaved") {
        dispatchRaw(action);

        return;
      }

      const recordsHistory = HISTORY_RECORDING_ACTION_TYPES.has(action.type);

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
          syncHistoryHud();
        }
      }

      dispatchRaw(action);
    },
    [syncHistoryHud],
  );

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
    syncHistoryHud();
  }, [syncHistoryHud]);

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
    syncHistoryHud();
  }, [syncHistoryHud]);

  const onMoveGestureStart = useCallback(() => {
    const s = stateRef.current;

    pastRef.current.push({
      project: structuredClone(s.project),
      selectedElementIds: [...s.selectedElementIds],
    });
    futureRef.current = [];
    mergeCoalesceUntilRef.current = 0;
    syncHistoryHud();
  }, [syncHistoryHud]);

  const onCanvasElementDragStart = useCallback(() => {
    canvasElementDragActiveRef.current = true;
    clearAutosaveTimers();
  }, [clearAutosaveTimers]);

  /**
   * @param scheduleAutosave — `false` for cancel / lost capture / leave edge cases only (no debounce kick).
   */
  const onCanvasElementDragEnd = useCallback(
    (scheduleAutosave: boolean) => {
      canvasElementDragActiveRef.current = false;

      if (scheduleAutosave) {
        setCanvasDragCommitSeq((n) => n + 1);
        queueMicrotask(() => {
          scheduleAutosaveDebounced();
        });
      }
    },
    [scheduleAutosaveDebounced],
  );

  const handleInspectorColorPickerOpen = useCallback(() => {
    clearAutosaveTimers();
    inspectorColorPickerAutosaveHoldRef.current += 1;
  }, [clearAutosaveTimers]);

  const handleInspectorColorPickerDismiss = useCallback(() => {
    inspectorColorPickerAutosaveHoldRef.current = Math.max(0, inspectorColorPickerAutosaveHoldRef.current - 1);
    queueMicrotask(() => {
      scheduleAutosaveDebounced();
    });
  }, [scheduleAutosaveDebounced]);

  const onStarMapResize = useCallback((elementId: string, patch: Partial<EditorElement>) => {
    dispatchRaw({ type: "resizeElement", elementId, patch });
  }, []);

  const onStarMapResizeGestureEnd = useCallback(() => {
    pendingStarMapRasterRefreshRef.current = true;
  }, []);

  useEffect(() => {
    pastRef.current = [];
    futureRef.current = [];
    syncHistoryHud();
    dispatchRaw({ type: "load", project: initialProject });
  }, [initialProject, syncHistoryHud]);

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

      if (pendingStarMapRasterRefreshRef.current) {
        pendingStarMapRasterRefreshRef.current = false;

        if (sessionRef.current) {
          try {
            await refreshProjectStarMapImage(saved.id);
          } catch {
            /* best-effort: dimensions are already persisted */
          }
        }
      }

      if (!silent) {
        setFeedback(t("saveSuccess"));
      }

      dismissSaveErrorToast();

      return saved;
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "Save failed";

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

            const retrySave = async () => {
              const latest = stateRef.current;

              if (!latest.isDirty) {
                return;
              }

              try {
                await flushSaveHolderRef.current.fn(latest.project, true);
              } catch {
                /* new error toast from flushSave */
              }
            };

            void retrySave();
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

      if (target.closest("input, textarea, select, [contenteditable='true'], [role='dialog']")) {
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
      queueMicrotask(() => {
        clearAutosaveTimers();
      });

      return;
    }

    if (canvasElementDragActiveRef.current) {
      return;
    }

    if (inspectorColorPickerAutosaveHoldRef.current > 0) {
      return;
    }

    queueMicrotask(() => {
      scheduleAutosaveDebounced();
    });

    return () => {
      if (canvasElementDragActiveRef.current) {
        return;
      }

      if (inspectorColorPickerAutosaveHoldRef.current > 0) {
        return;
      }

      queueMicrotask(() => {
        clearAutosaveTimers();
      });
    };
  }, [
    state.project,
    state.isDirty,
    autosavePersistDelayMs,
    canvasDragCommitSeq,
    clearAutosaveTimers,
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
    (elementIds: readonly string[], additive: boolean, additiveMergeBase?: readonly string[] | null) => {
      const ids = [...elementIds];

      if (additive) {
        const base = additiveMergeBase != null ? additiveMergeBase : stateRef.current.selectedElementIds;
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
      const el = stateRef.current.project.elements.find((e) => e.id === elementId);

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

  const handleRemoveLayer = useCallback(
    (elementId: string) => {
      dispatchWithHistory({ type: "removeElement", elementId });
    },
    [dispatchWithHistory],
  );

  const handleToggleLayerVisibility = useCallback(
    (elementId: string) => {
      const el = stateRef.current.project.elements.find((e) => e.id === elementId);

      if (!el) {
        return;
      }

      const currentlyVisible = el.visible !== false;

      dispatchWithHistory({
        type: "updateElement",
        elementId,
        patch: { visible: !currentlyVisible },
      });

      if (currentlyVisible && stateRef.current.selectedElementIds.includes(elementId)) {
        dispatchWithHistory({
          type: "setSelection",
          elementIds: stateRef.current.selectedElementIds.filter((id) => id !== elementId),
        });
      }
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

      const copyLabel = locale === "ru" ? `Копия: ${source.name}` : `Copy of ${source.name}`;
      const duplicated = await duplicateEditorProject(source, copyLabel);

      router.push(`/projects/${duplicated.id}`);
    } catch (duplicateError) {
      const msg = duplicateError instanceof Error ? duplicateError.message : t("duplicateProjectFailed");

      setError(msg);
    }
  }, [locale, router, session, t]);

  const handleExport = useCallback(
    async (format: "png" | "pdf") => {
      setError(null);
      setFeedback(null);

      if (!session) {
        const path = `/projects/${state.project.id}`;

        router.push(`/auth?redirect=${encodeURIComponent(path)}`);

        return;
      }

      try {
        let activeProject = state.project;

        if (state.isDirty) {
          activeProject = await flushSaveHolderRef.current.fn(state.project, true);
        }

        await exportPoster(activeProject.id, format);
      } catch (exportError) {
        const msg = exportError instanceof Error ? exportError.message : "Export failed";

        if (!state.isDirty) {
          setError(msg);
        }
      }
    },
    [exportPoster, router, session, state.isDirty, state.project],
  );

  const handleExportPng = useCallback(() => {
    void handleExport("png");
  }, [handleExport]);

  const handleExportPdf = useCallback(() => {
    void handleExport("pdf");
  }, [handleExport]);

  const handleProjectMetaPatched = useCallback(
    (patch: Partial<Pick<EditorProject, "name" | "description" | "updatedAt">>) => {
      dispatchWithHistory({ type: "patchProjectMeta", patch });
    },
    [dispatchWithHistory],
  );

  const handleAddElement = useCallback(
    (elementType: ElementType) => {
      dispatchWithHistory({ type: "addElement", elementType, locale });
    },
    [dispatchWithHistory, locale],
  );

  const handleMoveLayerOrder = useCallback(
    (activeIndex: number, overIndex: number) => {
      dispatchWithHistory({ type: "moveElementLayerOrder", activeIndex, overIndex });
    },
    [dispatchWithHistory],
  );

  const handleRenameLayer = useCallback(
    (elementId: string, name: string) => {
      dispatchWithHistory({ type: "updateElement", elementId, patch: { name } });
    },
    [dispatchWithHistory],
  );

  const handleMoveElements = useCallback(
    (moves: ReadonlyArray<{ elementId: string; x: number; y: number }>) => {
      dispatchWithHistory({ type: "moveElements", moves });
    },
    [dispatchWithHistory],
  );

  const handleRemoveSelected = useCallback(() => {
    dispatchWithHistory({ type: "removeElements", elementIds: stateRef.current.selectedElementIds });
  }, [dispatchWithHistory]);

  const handleProjectFieldChange = useCallback(
    (
      field: keyof Pick<
        EditorProject,
        | "posterWidth"
        | "posterHeight"
        | "backgroundColor"
        | "posterBackgroundUserImageId"
        | "posterBackgroundObjectFit"
        | "posterBackgroundObjectPosition"
        | "posterBackgroundImageVisible"
      >,
      value: string | number | null | boolean,
    ) => {
      dispatchWithHistory({ type: "setProjectField", field, value });
    },
    [dispatchWithHistory],
  );

  const handlePosterCanvasSizeChange = useCallback(
    (posterWidth: number, posterHeight: number) => {
      dispatchWithHistory({ type: "setPosterCanvasSize", posterWidth, posterHeight });
    },
    [dispatchWithHistory],
  );

  const handleElementChange = useCallback(
    (elementId: string, patch: Partial<EditorElement>) => {
      dispatchWithHistory({ type: "updateElement", elementId, patch });
    },
    [dispatchWithHistory],
  );

  const handleConfigChange = useCallback(
    (elementId: string, patch: Record<string, unknown>) => {
      dispatchWithHistory({ type: "updateConfig", elementId, patch });
    },
    [dispatchWithHistory],
  );

  const handleClearSelection = useCallback(() => {
    handleCanvasSelect(null);
  }, [handleCanvasSelect]);

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden bg-background text-foreground transition-colors duration-200",
      )}
    >
      <div
        className={cn("grid min-h-0 flex-1 grid-cols-1 gap-0 xl:grid-cols-[300px_minmax(0,1fr)_320px] xl:grid-rows-1")}
      >
        <div className="min-h-0 xl:h-full">
          <ElementTreePanel
            projectId={state.project.id}
            isAuthenticated={Boolean(session)}
            onProjectMetaPatched={handleProjectMetaPatched}
            projectName={state.project.name}
            projectDescription={state.project.description}
            feedback={feedback}
            error={error}
            elements={state.project.elements}
            selectedElementIds={state.selectedElementIds}
            onSelect={handleLayerSelect}
            onAdd={handleAddElement}
            onMoveLayerOrder={handleMoveLayerOrder}
            onRemove={handleRemoveLayer}
            onDuplicateLayer={handleDuplicateLayer}
            layerRename={layerRename}
            setLayerRename={setLayerRename}
            onRenameLayer={handleRenameLayer}
            onToggleLayerVisibility={handleToggleLayerVisibility}
            revealLayerListRequest={revealLayerListRequest}
            onRevealLayerListRequestHandled={handleRevealLayerListRequestHandled}
            onDuplicateProject={handleDuplicateProject}
            onLayerOrderDragChange={setLayerOrderDragPreview}
            onLayerOrderPreviewChange={setLayerOrderPreviewElements}
            onLayerOrderDragActiveIdChange={setLayerOrderDragActiveId}
          />
        </div>

        <div className="flex min-h-0 min-w-0 flex-col xl:h-full">
          <div className="min-h-0 flex-1">
            <CanvasStage
              project={state.project}
              selectedElementIds={state.selectedElementIds}
              layerOrderDragPreview={layerOrderDragPreview}
              layerOrderPreviewElements={layerOrderPreviewElements}
              layerOrderDragActiveId={layerOrderDragActiveId}
              isAuthenticated={Boolean(session)}
              onSelect={handleCanvasSelect}
              onMarqueeSelect={handleMarqueeSelect}
              onMoveGestureStart={onMoveGestureStart}
              onCanvasElementDragStart={onCanvasElementDragStart}
              onCanvasElementDragEnd={onCanvasElementDragEnd}
              onMoveElements={handleMoveElements}
              onStarMapResize={onStarMapResize}
              onStarMapResizeGestureEnd={onStarMapResizeGestureEnd}
              onRemoveSelected={handleRemoveSelected}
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
            key={state.project.id}
            project={state.project}
            selectedElements={selectedElements}
            user={session?.user ?? null}
            saveFooterPending={autosaveFooterVisible || isSaving}
            onExportPng={handleExportPng}
            onExportPdf={handleExportPdf}
            isExporting={isExporting}
            onProjectFieldChange={handleProjectFieldChange}
            onColorPickerOpen={handleInspectorColorPickerOpen}
            onColorPickerDismiss={handleInspectorColorPickerDismiss}
            onPosterCanvasSizeChange={handlePosterCanvasSizeChange}
            onElementChange={handleElementChange}
            onConfigChange={handleConfigChange}
            mapRingFrameEditor={mapRingFrameEditor}
            onMapRingFrameEditorChange={setMapRingFrameEditor}
            onDuplicateLayer={handleDuplicateLayer}
            onRemoveLayer={handleRemoveLayer}
            onToggleLayerVisibility={handleToggleLayerVisibility}
            onOpenLayerRename={setLayerRename}
            onClearSelection={handleClearSelection}
          />
        </div>
      </div>
    </div>
  );
}
