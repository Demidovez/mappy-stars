import { type RefObject, useCallback } from "react";

import { type EditorState } from "@/entities/project";
import { type AuthSession } from "@/entities/user/auth/auth-types";
import { ApiRequestError, duplicateEditorProject } from "@/shared/api";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { type Locale } from "@/shared/lib/i18n/dictionaries";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { useAuthModal } from "@/widgets/auth-modal";

import { type FlushSaveFn } from "./useProjectSave";

type EditorRouter = { push: (href: string) => void };

type ProjectActionsParams = {
  flushSaveHolderRef: RefObject<{ fn: FlushSaveFn }>;
  locale: Locale;
  router: EditorRouter;
  session: AuthSession | null;
  stateRef: RefObject<EditorState>;
  exportPoster: (projectId: string, format: "pdf" | "png") => Promise<void>;
  onInsufficientCredits: () => void;
  setError: (value: null | string) => void;
  setFeedback: (value: null | string) => void;
  t: (key: string) => string;
};

/**
 * Project-level async actions that flush pending edits first: duplicate (navigates to the copy)
 * and export to PNG/PDF (opens auth modal when signed out).
 */
export function useProjectActions({
  stateRef,
  flushSaveHolderRef,
  session,
  locale,
  router,
  exportPoster,
  onInsufficientCredits,
  setError,
  setFeedback,
  t,
}: ProjectActionsParams) {
  const { openAuthModal } = useAuthModal();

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

      trackUmamiEvent("project_duplicate", { source: "editor" });
      router.push(`/projects/${duplicated.id}`);
    } catch (duplicateError) {
      reportUnexpectedError(duplicateError, { feature: "editor", surface: "client", action: "duplicate" });

      const msg = resolveApiErrorMessage(duplicateError, { locale, t }, "duplicateProjectFailed");

      setError(msg);
    }
  }, [stateRef, flushSaveHolderRef, locale, router, session, setError, setFeedback, t]);

  const runExport = useCallback(
    async (format: "pdf" | "png") => {
      try {
        let activeProject = stateRef.current.project;

        if (stateRef.current.isDirty) {
          activeProject = await flushSaveHolderRef.current.fn(stateRef.current.project, true);
        }

        await exportPoster(activeProject.id, format);
      } catch (exportError) {
        // 402 = not enough credits; prompt to buy instead of showing a raw error.
        if (exportError instanceof ApiRequestError && exportError.status === 402) {
          trackUmamiEvent("export_insufficient_credits", { format });
          onInsufficientCredits();

          return;
        }

        const msg = resolveApiErrorMessage(exportError, { locale, t }, "exportFailed");

        if (!stateRef.current.isDirty) {
          setError(msg);
        }
      }
    },
    [stateRef, flushSaveHolderRef, exportPoster, locale, onInsufficientCredits, setError, t],
  );

  const handleExport = useCallback(
    async (format: "pdf" | "png") => {
      setError(null);
      setFeedback(null);
      trackUmamiEvent("export_start", { format });

      if (!session) {
        trackUmamiEvent("export_auth_required", { format });
        openAuthModal({ onSuccess: () => runExport(format) });

        return;
      }

      await runExport(format);
    },
    [session, openAuthModal, runExport, setError, setFeedback],
  );

  const handleExportPng = useCallback(() => {
    void handleExport("png");
  }, [handleExport]);

  const handleExportPdf = useCallback(() => {
    void handleExport("pdf");
  }, [handleExport]);

  return { handleDuplicateProject, handleExportPng, handleExportPdf };
}
