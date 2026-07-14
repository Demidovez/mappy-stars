import { useCallback, useMemo } from "react";

import { useProjectsListTemplateActions } from "@/widgets/page-projects/hooks/useProjectsListTemplateActions";

type EditorProjectTemplateMenuParams = {
  projectId: string;
  projectName: string;
};

export function useEditorProjectTemplateMenu({ projectId, projectName }: EditorProjectTemplateMenuParams) {
  const templateActions = useProjectsListTemplateActions();
  const project = useMemo(() => ({ id: projectId, name: projectName }), [projectId, projectName]);

  const handleTemplateSelect = useCallback(() => {
    templateActions.handleCardTemplate(project);
  }, [project, templateActions]);

  return {
    templateHeaderProps: {
      showTemplateAction: templateActions.isAdmin,
      templateLabel: templateActions.resolveTemplateLabel(projectId),
      onTemplateSelect: templateActions.isAdmin ? handleTemplateSelect : undefined,
    },
    templateDialogProps: {
      description: templateActions.templateDescription,
      disabled: templateActions.templateDisabled,
      error: templateActions.templateDialogError,
      mode: templateActions.templateDialogMode,
      name: templateActions.templateName,
      onCancel: templateActions.handleTemplateCancel,
      onDelete: templateActions.handleTemplateDelete,
      onDeleteConfirmDismiss: templateActions.handleTemplateDeleteConfirmDismiss,
      onDescriptionChange: templateActions.handleTemplateDescriptionChange,
      onDisabledChange: templateActions.handleTemplateDisabledChange,
      onNameChange: templateActions.handleTemplateNameChange,
      onOpenChange: templateActions.handleTemplateDialogOpenChange,
      onSave: templateActions.handleTemplateSave,
      open: templateActions.templateDialogOpen,
      saving: templateActions.templateSaving,
    },
  };
}
