import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { type EditorState } from "@/entities/project";
import { EDITOR_AUTOSAVE_QUIET_MS, getEditorAutosavePersistDelayMs } from "@/shared/lib/editor-autosave";

import { type FlushSaveFn } from "./useProjectSave";

type EditorAutosaveParams = {
  flushSaveHolderRef: RefObject<{ fn: FlushSaveFn }>;
  state: EditorState;
  stateRef: RefObject<EditorState>;
};

/**
 * Two-phase debounced autosave ({@link EDITOR_AUTOSAVE_QUIET_MS} quiet window, then a persist
 * countdown with the "Saving…" footer). Pauses while a canvas element is being dragged or a
 * floating inspector color picker is open, and reschedules itself if a save fails.
 */
export function useEditorAutosave({ state, stateRef, flushSaveHolderRef }: EditorAutosaveParams) {
  /** While true, autosave debounce is not reset by `moveElements` / project churn. */
  const canvasElementDragActiveRef = useRef(false);
  /** Incremented while a floating inspector color picker is open (live drag updates project). */
  const inspectorColorPickerAutosaveHoldRef = useRef(0);
  const [canvasDragCommitSeq, setCanvasDragCommitSeq] = useState(0);
  const autosaveQuietTimerRef = useRef<null | number>(null);
  const autosavePersistTimerRef = useRef<null | number>(null);
  /** Latest {@link scheduleAutosaveDebounced} for async retry (avoids TDZ / self-reference in the callback). */
  const scheduleAutosaveDebouncedRef = useRef<() => void>(() => {});
  const [autosaveFooterVisible, setAutosaveFooterVisible] = useState(false);
  const autosavePersistDelayMs = useMemo(() => getEditorAutosavePersistDelayMs(), []);

  const clearAutosaveTimers = useCallback(() => {
    if (autosaveQuietTimerRef.current !== null) {
      window.clearTimeout(autosaveQuietTimerRef.current);
      autosaveQuietTimerRef.current = null;
    }

    if (autosavePersistTimerRef.current !== null) {
      window.clearTimeout(autosavePersistTimerRef.current);
      autosavePersistTimerRef.current = null;
    }

    setAutosaveFooterVisible(false);
  }, []);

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

            // The `await` above can let the ref flip; TS keeps the earlier
            // truthy narrowing, so this re-check is necessary, not redundant.
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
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
  }, [stateRef, flushSaveHolderRef, autosavePersistDelayMs, clearAutosaveTimers]);

  useEffect(() => {
    scheduleAutosaveDebouncedRef.current = scheduleAutosaveDebounced;
  }, [scheduleAutosaveDebounced]);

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

  return useMemo(
    () => ({
      autosaveFooterVisible,
      onCanvasElementDragStart,
      onCanvasElementDragEnd,
      handleInspectorColorPickerOpen,
      handleInspectorColorPickerDismiss,
    }),
    [
      autosaveFooterVisible,
      onCanvasElementDragStart,
      onCanvasElementDragEnd,
      handleInspectorColorPickerOpen,
      handleInspectorColorPickerDismiss,
    ],
  );
}
