import { type RefObject, useCallback } from "react";
import { toast } from "sonner";

import { type EditorState } from "@/entities/project";
import { type AuthSession } from "@/entities/user/auth/auth-types";
import { ApiRequestError, duplicateEditorProject } from "@/shared/api";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { type Locale } from "@/shared/lib/i18n/dictionaries";
import { isExportPdfRequiresPlusError, isProjectQuotaExceededError } from "@/shared/lib/projects-limits";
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
  onExportPdfRequiresPlus: () => void;
  onInsufficientCredits: () => void;
  onProjectQuotaExceeded: () => void;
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
  onExportPdfRequiresPlus,
  onInsufficientCredits,
  onProjectQuotaExceeded,
  t,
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

      const copyLabel = locale === "ru" ? `Копия: ${source.name}` : `Copy of ${source.name}`;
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

      const msg = resolveApiErrorMessage(duplicateError, { locale, t }, "duplicateProjectFailed");

      toast.error(msg, { closeButton: true, duration: 8000 });
    }
  }, [stateRef, flushSaveHolderRef, hasPlusPlan, locale, onProjectQuotaExceeded, router, session, t]);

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

        if (format === "pdf" && isExportPdfRequiresPlusError(exportError)) {
          trackUmamiEvent("plus_upgrade_prompt", { source: "editor_export_pdf" });
          onExportPdfRequiresPlus();

          return;
        }

        const msg = resolveApiErrorMessage(exportError, { locale, t }, "exportFailed");

        if (!stateRef.current.isDirty) {
          toast.error(msg, { closeButton: true, duration: 8000 });
        }
      }
    },
    [stateRef, flushSaveHolderRef, exportPoster, locale, onExportPdfRequiresPlus, onInsufficientCredits, t],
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
    if (session && !hasPlusPlan) {
      trackUmamiEvent("plus_upgrade_prompt", { source: "editor_export_pdf" });
      onExportPdfRequiresPlus();

      return;
    }

    void handleExport("pdf");
  }, [handleExport, hasPlusPlan, onExportPdfRequiresPlus, session]);

  return { handleDuplicateProject, handleExportPng, handleExportPdf };
}
