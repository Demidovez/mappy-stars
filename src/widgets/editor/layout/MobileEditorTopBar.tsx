"use client";

import { type EditorProject } from "@/entities/project";
import { useAuth } from "@/entities/user";
import { cn } from "@/shared/lib/utils";
import { Card } from "@/shared/ui";
import { ProjectTemplateDialog } from "@/widgets/page-projects/ProjectTemplateDialog";

import { DeleteProjectDialog } from "../element-tree/dialogs/DeleteProjectDialog";
import { ProjectRenameDialog } from "../element-tree/dialogs/ProjectRenameDialog";
import { ElementTreeHeader } from "../element-tree/ElementTreeHeader";
import { useEditorProjectTemplateMenu } from "../element-tree/hooks/useEditorProjectTemplateMenu";
import { useProjectMetaActions } from "../element-tree/hooks/useProjectMetaActions";
import { InspectorExportHeader } from "../inspector/InspectorExportHeader";
import { InspectorSaveIndicator } from "../inspector/InspectorSaveIndicator";
import { EDITOR_PANEL_CARD_CLASS } from "../panel-card-styles";

type MobileEditorTopBarProps = {
  isAuthenticated: boolean;
  isExporting: boolean;
  project: EditorProject;
  saveFooterPending: boolean;
  onExportPdf: () => void;
  onExportPng: () => void;
  onProjectMetaPatched: (patch: { name?: string; updatedAt?: string }) => void;
  onDuplicateProject?: () => Promise<void>;
};

export const MobileEditorTopBar = ({
  project,
  isAuthenticated,
  saveFooterPending,
  onExportPdf,
  onExportPng,
  isExporting,
  onProjectMetaPatched,
  onDuplicateProject,
}: MobileEditorTopBarProps) => {
  const { session } = useAuth();

  const projectMeta = useProjectMetaActions({
    projectId: project.id,
    isAuthenticated,
    projectName: project.name,
    sessionUserId: session?.user.id,
    onProjectMetaPatched,
    onDuplicateProject,
  });

  const { templateHeaderProps, templateDialogProps } = useEditorProjectTemplateMenu({
    projectId: project.id,
    projectName: project.name,
  });

  return (
    <>
      <Card
        className={cn(
          "pointer-events-auto z-20 shrink-0 rounded-none border-x-0 border-t-0 shadow-none",
          EDITOR_PANEL_CARD_CLASS,
        )}
        size="sm"
      >
        <div className="flex min-w-0 items-center gap-1 pr-2">
          <div className="min-w-0 flex-1">
            <ElementTreeHeader
              canDuplicateProject={onDuplicateProject !== undefined}
              deleteProjectSaving={projectMeta.deleteProjectSaving}
              duplicateProjectPending={projectMeta.duplicateProjectPending}
              onDuplicateProjectSelect={projectMeta.handleDuplicateProjectSelect}
              onOpenDeleteProjectSelect={projectMeta.handleOpenDeleteProjectSelect}
              onOpenRenameProjectSelect={projectMeta.handleOpenRenameProjectSelect}
              projectId={project.id}
              projectName={project.name}
              touchFriendly
              {...templateHeaderProps}
            />
          </div>
          <InspectorSaveIndicator saveFooterPending={saveFooterPending} />
          <InspectorExportHeader
            compact
            isExporting={isExporting}
            onExportPdf={onExportPdf}
            onExportPng={onExportPng}
            project={project}
          />
        </div>
      </Card>

      <ProjectRenameDialog
        error={projectMeta.projectDialogError}
        name={projectMeta.renameName}
        onCancel={projectMeta.handleRenameProjectCancelClick}
        onNameChange={projectMeta.handleRenameProjectNameChange}
        onOpenChange={projectMeta.handleRenameProjectDialogOpenChange}
        onSave={projectMeta.handleRenameProjectSaveClick}
        open={projectMeta.renameOpen}
        saving={projectMeta.renameSaving}
      />

      <DeleteProjectDialog
        error={projectMeta.deleteProjectError}
        onCancel={projectMeta.handleDeleteProjectCancelClick}
        onConfirm={projectMeta.handleDeleteProjectConfirmClick}
        onOpenChange={projectMeta.handleDeleteProjectDialogOpenChange}
        open={projectMeta.deleteProjectDialogOpen}
        saving={projectMeta.deleteProjectSaving}
      />

      <ProjectTemplateDialog {...templateDialogProps} />
    </>
  );
};
