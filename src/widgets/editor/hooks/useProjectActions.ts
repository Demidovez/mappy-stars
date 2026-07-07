import { type RefObject, useCallback, useMemo } from "react";
import { toast } from "sonner";

import { type EditorState } from "@/entities/project";
import { type AuthSession } from "@/entities/user/auth/auth-types";
import { ApiRequestError, duplicateEditorProject } from "@/shared/api";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { isProjectQuotaExceededError } from "@/shared/lib/projects-limits";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { useAuthModal } from "@/widgets/auth-modal";

import { type FlushSaveFn } from "./useProjectSave";

type EditorRouter = { push: (href: string) => void };

type ProjectActionsParams = {
  flushSaveHolderRef: RefObject<{ fn: FlushSaveFn }>;
  router: EditorRouter;
  session: AuthSession | null;
  stateRef: RefObject<EditorState>;
  exportPoster: (projectId: string, format: "pdf" | "png") => Promise<void>;
  onInsufficientCredits: () => void;
  onProjectQuotaExceeded: () => void;
  /** Records a successful export so the same, unchanged state can be re-downloaded for free. */
  onExportSucceeded?: (format: "pdf" | "png", exportContentKey: string | undefined) => void;
};

/**
 * Project-level async actions that flush pending edits first: duplicate (navigates to the copy)
 * and export to PNG/PDF (opens auth modal when signed out).
 */
export function useProjectActions({
  stateRef,
  flushSaveHolderRef,
  session,
  router,
  exportPoster,
  onInsufficientCredits,
  onProjectQuotaExceeded,
  onExportSucceeded,
}: ProjectActionsParams) {
  const { openAuthModal } = useAuthModal();
  const hasPlusPlan = userHasPlusPlan(session?.user.subscriptionTier);

  const handleDuplicateProject = useCallback(async () => {
    if (!session) {
      return;
    }

    try {
      let source = stateRef.current.project;

      if (stateRef.current.isDirty) {
        source = await flushSaveHolderRef.current.fn(source, true);
      }

      const copyLabel = `Copy of ${source.name}`;
      const duplicated = await duplicateEditorProject(source, copyLabel);

      trackUmamiEvent("project_duplicate", { source: "editor" });
      router.push(`/projects/${duplicated.id}`);
    } catch (duplicateError) {
      reportUnexpectedError(duplicateError, { feature: "editor", surface: "client", action: "duplicate" });

      if (!hasPlusPlan && isProjectQuotaExceededError(duplicateError)) {
        trackUmamiEvent("plus_upgrade_prompt", { source: "editor_duplicate" });
        onProjectQuotaExceeded();

        return;
      }

      const msg = resolveApiErrorMessage(duplicateError, "Could not duplicate the project");

      toast.error(msg, { closeButton: true, duration: 8000 });
    }
  }, [stateRef, flushSaveHolderRef, hasPlusPlan, onProjectQuotaExceeded, router, session]);

  const runExport = useCallback(
    async (format: "pdf" | "png") => {
      try {
        let activeProject = stateRef.current.project;

        if (stateRef.current.isDirty) {
          activeProject = await flushSaveHolderRef.current.fn(stateRef.current.project, true);
        }

        await exportPoster(activeProject.id, format);
        // The just-exported state can now be re-downloaded for free until the project changes.
        onExportSucceeded?.(format, activeProject.exportContentSignature ?? activeProject.updatedAt);
      } catch (exportError) {
        // 402 = not enough credits; prompt to buy instead of showing a raw error.
        if (exportError instanceof ApiRequestError && exportError.status === 402) {
          trackUmamiEvent("export_insufficient_credits", { format });
          onInsufficientCredits();

          return;
        }

        // Always surface an export failure — it's a distinct action from saving, so a
        // pending unsaved change (isDirty) must not swallow the "export failed" toast (M15).
        const msg = resolveApiErrorMessage(exportError, "Export failed");

        toast.error(msg, { closeButton: true, duration: 8000 });
      }
    },
    [stateRef, flushSaveHolderRef, exportPoster, onInsufficientCredits, onExportSucceeded],
  );

  const handleExport = useCallback(
    async (format: "pdf" | "png") => {
      trackUmamiEvent("export_start", { format });

      if (!session) {
        trackUmamiEvent("export_auth_required", { format });
        openAuthModal({ onSuccess: () => runExport(format) });

        return;
      }

      await runExport(format);
    },
    [session, openAuthModal, runExport],
  );

  const handleExportPng = useCallback(() => {
    void handleExport("png");
  }, [handleExport]);

  const handleExportPdf = useCallback(() => {
    void handleExport("pdf");
  }, [handleExport]);

  return useMemo(
    () => ({ handleDuplicateProject, handleExportPng, handleExportPdf }),
    [handleDuplicateProject, handleExportPng, handleExportPdf],
  );
}
