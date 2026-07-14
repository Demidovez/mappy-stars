import { ProjectDeleteDialog } from "./ProjectDeleteDialog";
import { ProjectRenameDialog } from "./ProjectRenameDialog";
import { ProjectsPlusUpgradeDialog } from "./ProjectsPlusUpgradeDialog";
import { ProjectTemplateDialog } from "./ProjectTemplateDialog";
import { TemplatesPickerDialog } from "./TemplatesPickerDialog";

import type { ProjectTemplateSummary } from "@/shared/api";

type ProjectsListDialogsProps = {
  createFromTemplatePending: boolean;
  deleteOpen: boolean;
  deleteProjectName: string | undefined;
  deleteSaving: boolean;
  plusUpgradeOpen: boolean;
  renameError: null | string;
  renameName: string;
  renameOpen: boolean;
  renameSaving: boolean;
  soleProjectId: null | string;
  templateDescription: string;
  templateDialogError: null | string;
  templateDialogMode: "set" | "update";
  templateDialogOpen: boolean;
  templateDisabled: boolean;
  templateName: string;
  templatePickerOpen: boolean;
  templatePickerTemplates: ProjectTemplateSummary[];
  templatePickerTemplatesLoading: boolean;
  templateSaving: boolean;
  onCreateFromTemplate: (templateId: string) => void;
  onDeleteCancel: () => void;
  onDeleteConfirm: () => void;
  onDeleteOpenChange: (open: boolean) => void;
  onPlusUpgradeOpenChange: (open: boolean) => void;
  onRenameCancel: () => void;
  onRenameNameChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRenameOpenChange: (open: boolean) => void;
  onRenameSave: () => void;
  onTemplateCancel: () => void;
  onTemplateDelete: () => void;
  onTemplateDeleteConfirmDismiss: () => void;
  onTemplateDescriptionChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onTemplateDialogOpenChange: (open: boolean) => void;
  onTemplateDisabledChange: (checked: boolean) => void;
  onTemplateNameChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onTemplatePickerOpenChange: (open: boolean) => void;
  onTemplateSave: () => void;
};

export const ProjectsListDialogs = ({
  createFromTemplatePending,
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
  onCreateFromTemplate,
  onTemplateCancel,
  onTemplateDelete,
  onTemplateDeleteConfirmDismiss,
  onTemplateDescriptionChange,
  onTemplateDialogOpenChange,
  onTemplateDisabledChange,
  onTemplateNameChange,
  onTemplatePickerOpenChange,
  onTemplateSave,
  plusUpgradeOpen,
  renameError,
  renameName,
  renameOpen,
  renameSaving,
  soleProjectId,
  templateDescription,
  templateDialogError,
  templateDialogMode,
  templateDialogOpen,
  templateDisabled,
  templateName,
  templatePickerOpen,
  templatePickerTemplates,
  templatePickerTemplatesLoading,
  templateSaving,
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

      <ProjectTemplateDialog
        description={templateDescription}
        disabled={templateDisabled}
        error={templateDialogError}
        mode={templateDialogMode}
        name={templateName}
        onCancel={onTemplateCancel}
        onDelete={onTemplateDelete}
        onDeleteConfirmDismiss={onTemplateDeleteConfirmDismiss}
        onDescriptionChange={onTemplateDescriptionChange}
        onDisabledChange={onTemplateDisabledChange}
        onNameChange={onTemplateNameChange}
        onOpenChange={onTemplateDialogOpenChange}
        onSave={onTemplateSave}
        open={templateDialogOpen}
        saving={templateSaving}
      />

      <TemplatesPickerDialog
        createPending={createFromTemplatePending}
        isLoading={templatePickerTemplatesLoading}
        onCreateFromTemplate={onCreateFromTemplate}
        onOpenChange={onTemplatePickerOpenChange}
        open={templatePickerOpen}
        templates={templatePickerTemplates}
      />
    </>
  );
};
