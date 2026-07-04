import { type RefObject, useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";

import { type EditorAction, type EditorProject, type EditorState } from "@/entities/project";
import { ApiRequestError, refreshProjectStarMapImage } from "@/shared/api";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import {
  type PostSaveSyncDecision,
  reconcileSelectedElementIdsAfterSave,
  resolvePostSaveSync,
  resolveProjectToPersist,
  resolveSyncedProjectAfterSave,
} from "@/shared/lib/editor-save-sync";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";

type SaveFn = (project: EditorProject) => Promise<EditorProject>;

export type FlushSaveFn = (project: EditorProject, silent: boolean) => Promise<EditorProject>;

type ProjectSaveParams = {
  save: SaveFn;
  sessionRef: RefObject<unknown>;
  stateRef: RefObject<EditorState>;
  dispatchRaw: (action: EditorAction) => void;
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
export function useProjectSave({ stateRef, sessionRef, dispatchRaw, save }: ProjectSaveParams) {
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
      // Freshest revision the server acknowledged in this loop. On the edited-during-save
      // retry path the reducer still holds the pre-save revision (only the sync branch
      // writes it back), so re-reading `updatedAt` from live state would re-send a stale
      // optimistic-concurrency base and 409 against our own previous save.
      let serverRevision: string | undefined;

      while (stateRef.current.isDirty) {
        const liveProject = stateRef.current.project;
        const projectAtSaveStart = liveProject;

        let projectToSave = resolveProjectToPersist(requestedProject, liveProject);

        if (serverRevision !== undefined && projectToSave.updatedAt !== serverRevision) {
          projectToSave = { ...projectToSave, updatedAt: serverRevision };
        }

        lastSaved = await saveRef.current(projectToSave);
        serverRevision = lastSaved.updatedAt ?? serverRevision;

        const decision: PostSaveSyncDecision = resolvePostSaveSync(
          projectAtSaveStart,
          stateRef.current.project,
          lastSaved,
        );

        if (decision.action === "retry") {
          // Persist the advanced base into the reducer as well, so a save that leaves
          // the loop later (error, unmount) doesn't strand a stale revision behind.
          if (lastSaved.updatedAt !== undefined) {
            dispatchRaw({ type: "patchProjectMeta", patch: { updatedAt: lastSaved.updatedAt } });
          }

          continue;
        }

        const savedProject = decision.saved;

        syncSavedProject(projectToSave, savedProject);
        await maybeRefreshStarMapRaster(savedProject);

        if (!silent) {
          toast.success("All changes saved", { closeButton: true, duration: 4000 });
        }

        dismissSaveErrorToast();
      }

      return lastSaved;
    },
    [dismissSaveErrorToast, dispatchRaw, maybeRefreshStarMapRaster, stateRef, syncSavedProject],
  );

  const flushSave = async (project: EditorProject, silent: boolean) => {
    try {
      return await enqueueSaveTask(saveQueueRef, () => executeSaveLoop(project, silent));
    } catch (saveError) {
      // Optimistic-concurrency conflict: another tab/device saved a newer version.
      // Don't retry (it would re-send the same stale base and loop) — offer a reload,
      // which re-fetches the authoritative server state.
      if (saveError instanceof ApiRequestError && saveError.status === 409) {
        dismissSaveErrorToast();

        const conflictToastId = ++saveErrorToastSeqRef.current;

        saveErrorToastIdRef.current = conflictToastId;
        toast.error("Project changed elsewhere", {
          id: conflictToastId,
          description: resolveApiErrorMessage(saveError, "Save failed"),
          duration: Number.POSITIVE_INFINITY,
          action: {
            label: "Reload",
            onClick: () => {
              if (typeof window !== "undefined") {
                window.location.reload();
              }
            },
          },
        });
        throw saveError;
      }

      reportUnexpectedError(saveError, { feature: "editor", surface: "client", action: "save" });

      const message = resolveApiErrorMessage(saveError, "Save failed");

      dismissSaveErrorToast();

      const toastId = ++saveErrorToastSeqRef.current;

      saveErrorToastIdRef.current = toastId;
      toast.error("Save failed", {
        id: toastId,
        description: message,
        duration: Number.POSITIVE_INFINITY,
        action: {
          label: "Retry",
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
