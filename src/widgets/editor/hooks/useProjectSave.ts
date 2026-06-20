import { type RefObject, useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";

import { type EditorAction, type EditorProject, type EditorState } from "@/entities/project";
import { refreshProjectStarMapImage } from "@/shared/api";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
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
  setFeedback: (value: null | string) => void;
  t: (key: string) => string;
};

/**
 * The manual/flush save: persists the project, syncs the server copy back into the reducer,
 * fires the best-effort star-map raster refresh, and surfaces a retry toast on failure.
 *
 * Returns `flushSaveHolderRef` (a stable indirection so the debounced autosave can call the
 * latest `flushSave` without a render-order dependency) and the shared
 * `pendingStarMapRasterRefreshRef` flag consumed here and set by the resize logic.
 */
export function useProjectSave({ stateRef, sessionRef, dispatchRaw, save, locale, t, setFeedback }: ProjectSaveParams) {
  const saveRef = useRef(save);
  const saveErrorToastIdRef = useRef<null | number>(null);
  const saveErrorToastSeqRef = useRef(0);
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
