import { ProjectDeleteDialog } from "./ProjectDeleteDialog";
import { ProjectRenameDialog } from "./ProjectRenameDialog";
import { ProjectsPlusUpgradeDialog } from "./ProjectsPlusUpgradeDialog";

type ProjectsListDialogsProps = {
  deleteOpen: boolean;
  deleteProjectName: string | undefined;
  deleteSaving: boolean;
  plusUpgradeOpen: boolean;
  renameError: null | string;
  renameName: string;
  renameOpen: boolean;
  renameSaving: boolean;
  soleProjectId: null | string;
  onDeleteCancel: () => void;
  onDeleteConfirm: () => void;
  onDeleteOpenChange: (open: boolean) => void;
  onPlusUpgradeOpenChange: (open: boolean) => void;
  onRenameCancel: () => void;
  onRenameNameChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRenameOpenChange: (open: boolean) => void;
  onRenameSave: () => void;
};

export const ProjectsListDialogs = ({
  deleteOpen,
  deleteProjectName,
  deleteSaving,
  onDeleteCancel,
  onDeleteConfirm,
  onDeleteOpenChange,
  onPlusUpgradeOpenChange,
  onRenameCancel,
  onRenameNameChange,
  onRenameOpenChange,
  onRenameSave,
  plusUpgradeOpen,
  renameError,
  renameName,
  renameOpen,
  renameSaving,
  soleProjectId,
}: ProjectsListDialogsProps) => {
  return (
    <>
      <ProjectRenameDialog
        error={renameError}
        name={renameName}
        onCancel={onRenameCancel}
        onNameChange={onRenameNameChange}
        onOpenChange={onRenameOpenChange}
        onSave={onRenameSave}
        open={renameOpen}
        saving={renameSaving}
      />

      <ProjectDeleteDialog
        onCancel={onDeleteCancel}
        onConfirm={onDeleteConfirm}
        onOpenChange={onDeleteOpenChange}
        open={deleteOpen}
        projectName={deleteProjectName}
        saving={deleteSaving}
      />

      <ProjectsPlusUpgradeDialog
        onOpenChange={onPlusUpgradeOpenChange}
        open={plusUpgradeOpen}
        soleProjectId={soleProjectId}
      />
    </>
  );
};
