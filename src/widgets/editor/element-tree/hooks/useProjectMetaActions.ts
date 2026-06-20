import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { deleteProject, updateProject } from "@/shared/api";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { type Locale } from "@/shared/lib/i18n/dictionaries";
import { trackUmamiEvent } from "@/shared/lib/umami";

type ProjectMetaActionsParams = {
  isAuthenticated: boolean;
  locale: Locale;
  projectDescription: null | string;
  projectId: string;
  projectName: string;
  onProjectMetaPatched: (patch: { description?: null | string; name?: string; updatedAt?: string }) => void;
  t: (key: string) => string;
  onDuplicateProject?: () => Promise<void>;
};

/**
 * Project-level actions exposed by the panel menu: rename, edit description, duplicate and delete.
 * Owns the related dialog state and async handlers; the panel only wires the returned values to UI.
 */
export function useProjectMetaActions({
  projectId,
  isAuthenticated,
  locale,
  projectName,
  projectDescription,
  onProjectMetaPatched,
  onDuplicateProject,
  t,
}: ProjectMetaActionsParams) {
  const router = useRouter();
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameName, setRenameName] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);
  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const [descriptionDraft, setDescriptionDraft] = useState("");
  const [descriptionSaving, setDescriptionSaving] = useState(false);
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
        description: updated.description,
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

  const handleDescriptionSave = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }

    setDescriptionSaving(true);
    setProjectDialogError(null);

    try {
      const updated = await updateProject(projectId, {
        description: descriptionDraft.trim() || "",
      });

      onProjectMetaPatched({
        name: updated.name,
        description: updated.description,
        updatedAt: updated.updatedAt,
      });
      trackUmamiEvent("project_description_save", { source: "editor" });
      setDescriptionOpen(false);
    } catch (err) {
      setProjectDialogError(resolveApiErrorMessage(err, { locale, t }, "projectUpdateFailed"));
    } finally {
      setDescriptionSaving(false);
    }
  }, [isAuthenticated, locale, projectId, descriptionDraft, onProjectMetaPatched, t]);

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

  const handleOpenDescriptionSelect = useCallback(() => {
    setDescriptionDraft(projectDescription ?? "");
    setProjectDialogError(null);
    setDescriptionOpen(true);
  }, [projectDescription]);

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

  const handleDescriptionDialogOpenChange = useCallback((open: boolean) => {
    if (!open) {
      setDescriptionOpen(false);
      setProjectDialogError(null);
    }
  }, []);

  const handleDescriptionDraftChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDescriptionDraft(event.target.value);
  }, []);

  const handleDescriptionCancelClick = useCallback(() => {
    setDescriptionOpen(false);
  }, []);

  const handleDescriptionSaveClick = useCallback(() => {
    void handleDescriptionSave();
  }, [handleDescriptionSave]);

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
    handleOpenDescriptionSelect,
    handleOpenDeleteProjectSelect,
    renameOpen,
    renameName,
    renameSaving,
    projectDialogError,
    handleRenameProjectDialogOpenChange,
    handleRenameProjectNameChange,
    handleRenameProjectCancelClick,
    handleRenameProjectSaveClick,
    descriptionOpen,
    descriptionDraft,
    descriptionSaving,
    handleDescriptionDialogOpenChange,
    handleDescriptionDraftChange,
    handleDescriptionCancelClick,
    handleDescriptionSaveClick,
    deleteProjectDialogOpen,
    deleteProjectError,
    handleDeleteProjectDialogOpenChange,
    handleDeleteProjectCancelClick,
    handleDeleteProjectConfirmClick,
  };
}
