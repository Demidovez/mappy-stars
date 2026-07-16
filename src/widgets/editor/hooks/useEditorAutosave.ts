import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { type EditorState } from "@/entities/project";
import { ApiRequestError } from "@/shared/api/http-error";
import { EDITOR_AUTOSAVE_QUIET_MS, getEditorAutosavePersistDelayMs } from "@/shared/lib/editor-autosave";

import { type FlushSaveFn } from "./useProjectSave";

type EditorAutosaveParams = {
  flushSaveHolderRef: RefObject<{ fn: FlushSaveFn }>;
  saveInFlightRef: RefObject<boolean>;
  state: EditorState;
  stateRef: RefObject<EditorState>;
};

/**
 * Two-phase debounced autosave ({@link EDITOR_AUTOSAVE_QUIET_MS} quiet window, then a persist
 * countdown with the "Saving…" footer). Pauses while a canvas element is being dragged or a
 * floating inspector color picker is open, and reschedules itself if a save fails.
 */
export function useEditorAutosave({ state, stateRef, flushSaveHolderRef, saveInFlightRef }: EditorAutosaveParams) {
  /** While true, autosave debounce is not reset by `moveElements` / project churn. */
  const canvasElementDragActiveRef = useRef(false);
  /** Incremented while a floating inspector color picker is open (live drag updates project). */
  const inspectorColorPickerAutosaveHoldRef = useRef(0);
  /** Incremented while the font family combobox dropdown is open (arrow-key preview updates project). */
  const inspectorFontFamilyAutosaveHoldRef = useRef(0);
  const [canvasDragCommitSeq, setCanvasDragCommitSeq] = useState(0);
  const autosaveQuietTimerRef = useRef<null | number>(null);
  const autosavePersistTimerRef = useRef<null | number>(null);
  /** Bumped when timers clear so stale persistAutosave runs exit after await. */
  const persistGenerationRef = useRef(0);
  /** Latest {@link scheduleAutosaveDebounced} for async retry (avoids TDZ / self-reference in the callback). */
  const scheduleAutosaveDebouncedRef = useRef<() => void>(() => {});
  const [autosaveFooterVisible, setAutosaveFooterVisible] = useState(false);
  const autosavePersistDelayMs = useMemo(() => getEditorAutosavePersistDelayMs(), []);

  const isInspectorAutosaveHeld = useCallback(() => {
    return inspectorColorPickerAutosaveHoldRef.current > 0 || inspectorFontFamilyAutosaveHoldRef.current > 0;
  }, []);

  const clearAutosaveTimers = useCallback(() => {
    persistGenerationRef.current += 1;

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

    if (isInspectorAutosaveHeld()) {
      return;
    }

    clearAutosaveTimers();

    const generation = persistGenerationRef.current;

    autosaveQuietTimerRef.current = window.setTimeout(() => {
      autosaveQuietTimerRef.current = null;

      if (generation !== persistGenerationRef.current) {
        return;
      }

      if (!stateRef.current.isDirty) {
        return;
      }

      if (canvasElementDragActiveRef.current) {
        return;
      }

      if (isInspectorAutosaveHeld()) {
        return;
      }

      setAutosaveFooterVisible(true);

      autosavePersistTimerRef.current = window.setTimeout(() => {
        autosavePersistTimerRef.current = null;

        if (generation !== persistGenerationRef.current) {
          return;
        }

        const persistAutosave = async () => {
          if (generation !== persistGenerationRef.current) {
            return;
          }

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
          } catch (error) {
            if (generation !== persistGenerationRef.current) {
              return;
            }

            setAutosaveFooterVisible(false);

            // A 409 is an optimistic-concurrency conflict: the base revision we'd
            // resend is stale, so retrying just re-conflicts forever (and re-raises
            // the sticky "Project changed elsewhere" toast every cycle). The conflict
            // toast owns recovery via reload — don't reschedule.
            if (error instanceof ApiRequestError && error.status === 409) {
              return;
            }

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
  }, [flushSaveHolderRef, autosavePersistDelayMs, clearAutosaveTimers, isInspectorAutosaveHeld, stateRef]);

  useEffect(() => {
    scheduleAutosaveDebouncedRef.current = scheduleAutosaveDebounced;
  }, [scheduleAutosaveDebounced]);

  useEffect(() => {
    const saveInFlightOnRun = saveInFlightRef.current;

    if (!state.isDirty) {
      queueMicrotask(() => {
        clearAutosaveTimers();
      });

      return;
    }

    if (canvasElementDragActiveRef.current) {
      return;
    }

    if (isInspectorAutosaveHeld()) {
      return;
    }

    // executeSaveLoop already persists edits made during an in-flight PUT (retry path).
    if (saveInFlightOnRun) {
      return;
    }

    queueMicrotask(() => {
      scheduleAutosaveDebounced();
    });

    return () => {
      if (canvasElementDragActiveRef.current) {
        return;
      }

      if (isInspectorAutosaveHeld()) {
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
    isInspectorAutosaveHeld,
    saveInFlightRef,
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

  const handleInspectorFontFamilyOpen = useCallback(() => {
    clearAutosaveTimers();
    inspectorFontFamilyAutosaveHoldRef.current += 1;
  }, [clearAutosaveTimers]);

  const handleInspectorFontFamilyDismiss = useCallback(() => {
    inspectorFontFamilyAutosaveHoldRef.current = Math.max(0, inspectorFontFamilyAutosaveHoldRef.current - 1);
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
      handleInspectorFontFamilyOpen,
      handleInspectorFontFamilyDismiss,
    }),
    [
      autosaveFooterVisible,
      onCanvasElementDragStart,
      onCanvasElementDragEnd,
      handleInspectorColorPickerOpen,
      handleInspectorColorPickerDismiss,
      handleInspectorFontFamilyOpen,
      handleInspectorFontFamilyDismiss,
    ],
  );
}
