"use client";

import { type ApiUser } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { Card } from "@/shared/ui";

import { DeleteProjectDialog } from "../element-tree/dialogs/DeleteProjectDialog";
import { ProjectRenameDialog } from "../element-tree/dialogs/ProjectRenameDialog";
import { ElementTreeHeader } from "../element-tree/ElementTreeHeader";
import { useProjectMetaActions } from "../element-tree/hooks/useProjectMetaActions";
import { InspectorExportHeader } from "../inspector/InspectorExportHeader";
import { InspectorSaveIndicator } from "../inspector/InspectorSaveIndicator";
import { EDITOR_PANEL_CARD_CLASS } from "../panel-card-styles";

type MobileEditorTopBarProps = {
  isAuthenticated: boolean;
  isExporting: boolean;
  projectId: string;
  projectName: string;
  saveFooterPending: boolean;
  user: ApiUser | null;
  onBuyCredits: () => void;
  onExportPdf: () => void;
  onExportPng: () => void;
  onProjectMetaPatched: (patch: { name?: string; updatedAt?: string }) => void;
  onDuplicateProject?: () => Promise<void>;
};

export const MobileEditorTopBar = ({
  projectId,
  isAuthenticated,
  projectName,
  saveFooterPending,
  user,
  onBuyCredits,
  onExportPdf,
  onExportPng,
  isExporting,
  onProjectMetaPatched,
  onDuplicateProject,
}: MobileEditorTopBarProps) => {
  const { locale, t } = useLocale();

  const projectMeta = useProjectMetaActions({
    projectId,
    isAuthenticated,
    locale,
    projectName,
    onProjectMetaPatched,
    onDuplicateProject,
    t,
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
              isAuthenticated={isAuthenticated}
              onDuplicateProjectSelect={projectMeta.handleDuplicateProjectSelect}
              onOpenDeleteProjectSelect={projectMeta.handleOpenDeleteProjectSelect}
              onOpenRenameProjectSelect={projectMeta.handleOpenRenameProjectSelect}
              projectName={projectName}
              t={t}
            />
          </div>
          <InspectorSaveIndicator saveFooterPending={saveFooterPending} />
          <InspectorExportHeader
            compact
            isExporting={isExporting}
            onBuyCredits={onBuyCredits}
            onExportPdf={onExportPdf}
            onExportPng={onExportPng}
            user={user}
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
        t={t}
      />

      <DeleteProjectDialog
        error={projectMeta.deleteProjectError}
        onCancel={projectMeta.handleDeleteProjectCancelClick}
        onConfirm={projectMeta.handleDeleteProjectConfirmClick}
        onOpenChange={projectMeta.handleDeleteProjectDialogOpenChange}
        open={projectMeta.deleteProjectDialogOpen}
        saving={projectMeta.deleteProjectSaving}
        t={t}
      />
    </>
  );
};
