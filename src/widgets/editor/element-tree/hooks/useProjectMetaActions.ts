import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { deleteProject, updateProject } from "@/shared/api";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { type Locale } from "@/shared/lib/i18n/dictionaries";
import { trackUmamiEvent } from "@/shared/lib/umami";

type ProjectMetaActionsParams = {
  isAuthenticated: boolean;
  locale: Locale;
  projectId: string;
  projectName: string;
  onProjectMetaPatched: (patch: { name?: string; updatedAt?: string }) => void;
  t: (key: string) => string;
  onDuplicateProject?: () => Promise<void>;
};

/**
 * Project-level actions exposed by the panel menu: rename, duplicate and delete.
 * Owns the related dialog state and async handlers; the panel only wires the returned values to UI.
 */
export function useProjectMetaActions({
  projectId,
  isAuthenticated,
  locale,
  projectName,
  onProjectMetaPatched,
  onDuplicateProject,
  t,
}: ProjectMetaActionsParams) {
  const router = useRouter();
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameName, setRenameName] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);
  const [projectDialogError, setProjectDialogError] = useState<null | string>(null);
  const [duplicateProjectPending, setDuplicateProjectPending] = useState(false);
  const [deleteProjectDialogOpen, setDeleteProjectDialogOpen] = useState(false);
  const [deleteProjectSaving, setDeleteProjectSaving] = useState(false);
  const [deleteProjectError, setDeleteProjectError] = useState<null | string>(null);

  const handleRenameSave = useCallback(async () => {
    const trimmed = renameName.trim();

    if (!trimmed || !isAuthenticated) {
      return;
    }

    setRenameSaving(true);
    setProjectDialogError(null);

    try {
      const updated = await updateProject(projectId, {
        name: trimmed,
      });

      onProjectMetaPatched({
        name: updated.name,
        updatedAt: updated.updatedAt,
      });
      trackUmamiEvent("project_rename_save", { source: "editor" });
      setRenameOpen(false);
    } catch (err) {
      setProjectDialogError(resolveApiErrorMessage(err, { locale, t }, "projectUpdateFailed"));
    } finally {
      setRenameSaving(false);
    }
  }, [renameName, isAuthenticated, locale, projectId, onProjectMetaPatched, t]);

  const handleDeleteProjectConfirm = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }

    setDeleteProjectSaving(true);
    setDeleteProjectError(null);

    try {
      await deleteProject(projectId);
      trackUmamiEvent("project_delete_confirm", { source: "editor" });
      setDeleteProjectDialogOpen(false);
      router.push("/projects");
    } catch (err) {
      setDeleteProjectError(resolveApiErrorMessage(err, { locale, t }, "deleteProjectFailed"));
    } finally {
      setDeleteProjectSaving(false);
    }
  }, [isAuthenticated, locale, projectId, router, t]);

  const handleDuplicateProjectSelect = useCallback(() => {
    if (!onDuplicateProject) {
      return;
    }

    const runDuplicateProject = async () => {
      setDuplicateProjectPending(true);

      try {
        await onDuplicateProject();
      } finally {
        setDuplicateProjectPending(false);
      }
    };

    void runDuplicateProject();
  }, [onDuplicateProject]);

  const handleOpenRenameProjectSelect = useCallback(() => {
    setRenameName(projectName);
    setProjectDialogError(null);
    setRenameOpen(true);
  }, [projectName]);

  const handleOpenDeleteProjectSelect = useCallback(() => {
    setDeleteProjectError(null);
    setDeleteProjectDialogOpen(true);
  }, []);

  const handleRenameProjectDialogOpenChange = useCallback((open: boolean) => {
    if (!open) {
      setRenameOpen(false);
      setProjectDialogError(null);
    }
  }, []);

  const handleRenameProjectNameChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setRenameName(event.target.value);
  }, []);

  const handleRenameProjectCancelClick = useCallback(() => {
    setRenameOpen(false);
  }, []);

  const handleRenameProjectSaveClick = useCallback(() => {
    void handleRenameSave();
  }, [handleRenameSave]);

  const handleDeleteProjectDialogOpenChange = useCallback((open: boolean) => {
    if (!open) {
      setDeleteProjectDialogOpen(false);
      setDeleteProjectError(null);
    }
  }, []);

  const handleDeleteProjectCancelClick = useCallback(() => {
    setDeleteProjectDialogOpen(false);
  }, []);

  const handleDeleteProjectConfirmClick = useCallback(() => {
    void handleDeleteProjectConfirm();
  }, [handleDeleteProjectConfirm]);

  return {
    duplicateProjectPending,
    deleteProjectSaving,
    handleDuplicateProjectSelect,
    handleOpenRenameProjectSelect,
    handleOpenDeleteProjectSelect,
    renameOpen,
    renameName,
    renameSaving,
    projectDialogError,
    handleRenameProjectDialogOpenChange,
    handleRenameProjectNameChange,
    handleRenameProjectCancelClick,
    handleRenameProjectSaveClick,
    deleteProjectDialogOpen,
    deleteProjectError,
    handleDeleteProjectDialogOpenChange,
    handleDeleteProjectCancelClick,
    handleDeleteProjectConfirmClick,
  };
}
