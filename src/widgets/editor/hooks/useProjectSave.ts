import { type RefObject, useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";

import { type EditorAction, type EditorProject, type EditorState } from "@/entities/project";
import { refreshProjectStarMapImage } from "@/shared/api";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import {
  reconcileSelectedElementIdsAfterSave,
  resolvePostSaveSync,
  resolveProjectToPersist,
  resolveSyncedProjectAfterSave,
} from "@/shared/lib/editor-save-sync";
import { type Locale } from "@/shared/lib/i18n/dictionaries";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";

type SaveFn = (project: EditorProject) => Promise<EditorProject>;

export type FlushSaveFn = (project: EditorProject, silent: boolean) => Promise<EditorProject>;

type ProjectSaveParams = {
  locale: Locale;
  save: SaveFn;
  sessionRef: RefObject<unknown>;
  stateRef: RefObject<EditorState>;
  dispatchRaw: (action: EditorAction) => void;
  t: (key: string) => string;
};

function enqueueSaveTask<T>(queueRef: RefObject<Promise<void>>, task: () => Promise<T>): Promise<T> {
  const run = queueRef.current.then(task, task);

  queueRef.current = run.then(
    () => undefined,
    () => undefined,
  );

  return run;
}

/**
 * The manual/flush save: persists the project, syncs the server copy back into the reducer,
 * fires the best-effort star-map raster refresh, and surfaces a retry toast on failure.
 *
 * Returns `flushSaveHolderRef` (a stable indirection so the debounced autosave can call the
 * latest `flushSave` without a render-order dependency) and the shared
 * `pendingStarMapRasterRefreshRef` flag consumed here and set by the resize logic.
 */
export function useProjectSave({ stateRef, sessionRef, dispatchRaw, save, locale, t }: ProjectSaveParams) {
  const saveRef = useRef(save);
  const saveErrorToastIdRef = useRef<null | number>(null);
  const saveErrorToastSeqRef = useRef(0);
  /** Serializes overlapping flushSave calls (autosave + export + retry). */
  const saveQueueRef = useRef(Promise.resolve());
  /** After debounced circle star-map size edits, refresh SVG on server once editor state is persisted. */
  const pendingStarMapRasterRefreshRef = useRef(false);

  const flushSaveHolderRef = useRef<{ fn: FlushSaveFn }>({
    fn: () => Promise.reject(new Error("flushSave not initialized")),
  });

  const dismissSaveErrorToast = useCallback(() => {
    const id = saveErrorToastIdRef.current;

    if (id !== null) {
      toast.dismiss(id);
      saveErrorToastIdRef.current = null;
    }
  }, []);

  const syncSavedProject = useCallback(
    (persisted: EditorProject, saved: EditorProject) => {
      const project = resolveSyncedProjectAfterSave(persisted, saved);

      dispatchRaw({
        type: "syncProjectFromServer",
        project,
        selectedElementIds: reconcileSelectedElementIdsAfterSave(project, stateRef.current.selectedElementIds),
      });
    },
    [dispatchRaw, stateRef],
  );

  const maybeRefreshStarMapRaster = useCallback(
    async (saved: EditorProject) => {
      if (!pendingStarMapRasterRefreshRef.current) {
        return;
      }

      pendingStarMapRasterRefreshRef.current = false;

      if (!sessionRef.current) {
        return;
      }

      try {
        await refreshProjectStarMapImage(saved.id);
      } catch {
        /* best-effort: dimensions are already persisted */
      }
    },
    [sessionRef],
  );

  const executeSaveLoop = useCallback(
    async (requestedProject: EditorProject, silent: boolean): Promise<EditorProject> => {
      let lastSaved = resolveProjectToPersist(requestedProject, stateRef.current.project);

      while (stateRef.current.isDirty) {
        const liveProject = stateRef.current.project;
        const projectAtSaveStart = liveProject;
        const projectToSave = resolveProjectToPersist(requestedProject, liveProject);

        lastSaved = await saveRef.current(projectToSave);

        const decision = resolvePostSaveSync(projectAtSaveStart, stateRef.current.project, lastSaved);

        if (decision.action === "retry") {
          continue;
        }

        syncSavedProject(projectToSave, decision.saved);
        await maybeRefreshStarMapRaster(decision.saved);

        if (!silent) {
          toast.success(t("saveSuccess"), { closeButton: true, duration: 4000 });
        }

        dismissSaveErrorToast();
      }

      return lastSaved;
    },
    [dismissSaveErrorToast, maybeRefreshStarMapRaster, stateRef, syncSavedProject, t],
  );

  const flushSave = async (project: EditorProject, silent: boolean) => {
    try {
      return await enqueueSaveTask(saveQueueRef, () => executeSaveLoop(project, silent));
    } catch (saveError) {
      reportUnexpectedError(saveError, { feature: "editor", surface: "client", action: "save" });

      const message = resolveApiErrorMessage(saveError, { locale, t }, "saveFailed");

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
    flushSaveHolderRef.current.fn = flushSave;
  });

  return { flushSaveHolderRef, pendingStarMapRasterRefreshRef };
}
