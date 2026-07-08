import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { deleteProject, updateProject } from "@/shared/api";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { removeProjectFromProjectsListCache } from "@/shared/lib/projects-list-cache";
import { restoreBodyPointerEventsIfStuck } from "@/shared/lib/restore-body-pointer-events";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { useAuthModal } from "@/widgets/auth-modal";

type ProjectMetaActionsParams = {
  isAuthenticated: boolean;
  projectId: string;
  projectName: string;
  sessionUserId?: string;
  onProjectMetaPatched: (patch: { name?: string; updatedAt?: string }) => void;
  onDuplicateProject?: () => Promise<void>;
};

/**
 * Project-level actions exposed by the panel menu: rename, duplicate and delete.
 * Owns the related dialog state and async handlers; the panel only wires the returned values to UI.
 */
export function useProjectMetaActions({
  projectId,
  isAuthenticated,
  projectName,
  sessionUserId,
  onProjectMetaPatched,
  onDuplicateProject,
}: ProjectMetaActionsParams) {
  const router = useRouter();
  const { openAuthModal } = useAuthModal();
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameName, setRenameName] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);
  const [projectDialogError, setProjectDialogError] = useState<null | string>(null);
  const [duplicateProjectPending, setDuplicateProjectPending] = useState(false);
  const [deleteProjectDialogOpen, setDeleteProjectDialogOpen] = useState(false);
  const [deleteProjectSaving, setDeleteProjectSaving] = useState(false);
  const [deleteProjectError, setDeleteProjectError] = useState<null | string>(null);

  const runWithAuth = useCallback(
    (action: () => Promise<void> | void) => {
      if (isAuthenticated) {
        void action();

        return;
      }

      openAuthModal({ onSuccess: action });
    },
    [isAuthenticated, openAuthModal],
  );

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
      setProjectDialogError(resolveApiErrorMessage(err, "Could not update the project"));
    } finally {
      setRenameSaving(false);
    }
  }, [renameName, isAuthenticated, projectId, onProjectMetaPatched]);

  const handleDeleteProjectConfirm = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }

    setDeleteProjectSaving(true);
    setDeleteProjectError(null);

    try {
      await deleteProject(projectId);
      trackUmamiEvent("project_delete_confirm", { source: "editor" });

      if (sessionUserId) {
        removeProjectFromProjectsListCache(sessionUserId, projectId);
      }

      setDeleteProjectDialogOpen(false);
      window.setTimeout(() => {
        restoreBodyPointerEventsIfStuck();
        router.push("/projects");
      }, 150);
    } catch (err) {
      setDeleteProjectError(resolveApiErrorMessage(err, "Could not delete the project"));
    } finally {
      setDeleteProjectSaving(false);
    }
  }, [isAuthenticated, projectId, router, sessionUserId]);

  const handleDuplicateProjectSelect = useCallback(() => {
    if (!onDuplicateProject) {
      return;
    }

    runWithAuth(async () => {
      setDuplicateProjectPending(true);

      try {
        await onDuplicateProject();
      } finally {
        setDuplicateProjectPending(false);
      }
    });
  }, [onDuplicateProject, runWithAuth]);

  const handleOpenRenameProjectSelect = useCallback(() => {
    runWithAuth(() => {
      setRenameName(projectName);
      setProjectDialogError(null);
      setRenameOpen(true);
    });
  }, [projectName, runWithAuth]);

  const handleOpenDeleteProjectSelect = useCallback(() => {
    runWithAuth(() => {
      setDeleteProjectError(null);

      window.setTimeout(() => {
        setDeleteProjectDialogOpen(true);
      }, 0);
    });
  }, [runWithAuth]);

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
