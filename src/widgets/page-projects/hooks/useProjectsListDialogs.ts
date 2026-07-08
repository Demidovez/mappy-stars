import { useCallback, useState } from "react";
import { toast } from "sonner";

import { type AuthSession } from "@/entities/user/auth/auth-types";
import { deleteProject, type ProjectSummary, updateProject } from "@/shared/api";
import { resolveApiErrorDescription, resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { restoreBodyPointerEventsIfStuck } from "@/shared/lib/restore-body-pointer-events";
import { trackUmamiEvent } from "@/shared/lib/umami";

type UseProjectsListDialogsParams = {
  session: AuthSession | null;
  runWithAuth: (action: () => Promise<void> | void) => void;
  updateProjectsCache: (updater: (current: ProjectSummary[]) => ProjectSummary[]) => void;
};

export function useProjectsListDialogs({ runWithAuth, session, updateProjectsCache }: UseProjectsListDialogsParams) {
  const [renameTarget, setRenameTarget] = useState<null | ProjectSummary>(null);
  const [renameName, setRenameName] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);
  const [projectDialogError, setProjectDialogError] = useState<null | string>(null);
  const [deleteTarget, setDeleteTarget] = useState<null | ProjectSummary>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);

  const handleRenameDialogOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        setRenameTarget(null);
        setProjectDialogError(null);
      }
    },
    [setProjectDialogError, setRenameTarget],
  );

  const handleDeleteDialogOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        setDeleteTarget(null);
      }
    },
    [setDeleteTarget],
  );

  const handleRenameNameChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setRenameName(event.target.value);
    },
    [setRenameName],
  );

  const handleRenameCancelClick = useCallback(() => {
    setRenameTarget(null);
  }, [setRenameTarget]);

  const handleRenameSaveClick = useCallback(async () => {
    if (!session || !renameTarget) {
      return;
    }

    const trimmed = renameName.trim();

    if (!trimmed) {
      return;
    }

    setRenameSaving(true);
    setProjectDialogError(null);

    try {
      const updated = await updateProject(renameTarget.id, { name: trimmed });

      updateProjectsCache((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      trackUmamiEvent("project_rename_save", { source: "projects_list" });
      setRenameTarget(null);
    } catch (err) {
      setProjectDialogError(resolveApiErrorMessage(err, "Could not update the project"));
    } finally {
      setRenameSaving(false);
    }
  }, [renameName, renameTarget, session, setProjectDialogError, setRenameSaving, setRenameTarget, updateProjectsCache]);

  const handleDeleteCancelClick = useCallback(() => {
    setDeleteTarget(null);
  }, [setDeleteTarget]);

  const handleDeleteConfirmClick = useCallback(async () => {
    if (!session || !deleteTarget) {
      return;
    }

    setDeleteSaving(true);

    try {
      await deleteProject(deleteTarget.id);
      trackUmamiEvent("project_delete_confirm", { source: "projects_list" });

      const removedId = deleteTarget.id;

      setDeleteTarget(null);
      updateProjectsCache((prev) => prev.filter((p) => p.id !== removedId));
      window.setTimeout(() => {
        restoreBodyPointerEventsIfStuck();
      }, 150);
    } catch (err) {
      toast.error(resolveApiErrorMessage(err, "Could not delete the project"), {
        description: resolveApiErrorDescription(err, "Could not delete the project"),
      });
    } finally {
      setDeleteSaving(false);
    }
  }, [deleteTarget, session, setDeleteSaving, setDeleteTarget, updateProjectsCache]);

  const openRenameDialog = useCallback(
    (project: ProjectSummary) => {
      setRenameTarget(project);
      setRenameName(project.name);
      setProjectDialogError(null);
    },
    [setProjectDialogError, setRenameName, setRenameTarget],
  );

  const openDeleteDialog = useCallback(
    (project: ProjectSummary) => {
      window.setTimeout(() => {
        setDeleteTarget(project);
      }, 0);
    },
    [setDeleteTarget],
  );

  const handleCardRename = useCallback(
    (project: ProjectSummary) => {
      runWithAuth(() => openRenameDialog(project));
    },
    [openRenameDialog, runWithAuth],
  );

  const handleCardDelete = useCallback(
    (project: ProjectSummary) => {
      runWithAuth(() => openDeleteDialog(project));
    },
    [openDeleteDialog, runWithAuth],
  );

  return {
    deleteSaving,
    deleteTarget,
    handleCardDelete,
    handleCardRename,
    handleDeleteCancelClick,
    handleDeleteConfirmClick,
    handleDeleteDialogOpenChange,
    handleRenameCancelClick,
    handleRenameDialogOpenChange,
    handleRenameNameChange,
    handleRenameSaveClick,
    projectDialogError,
    renameName,
    renameSaving,
    renameTarget,
  };
}
