"use client";

import { type Dispatch, memo, type SetStateAction } from "react";

import { type EditorElement, type ElementType } from "@/entities/project";
import { type ApiUser } from "@/shared/api";
import { cn } from "@/shared/lib/utils";
import { Card } from "@/shared/ui";
import { ProjectTemplateDialog } from "@/widgets/page-projects/ProjectTemplateDialog";

import { InspectorFooter } from "../inspector/InspectorFooter";
import { EDITOR_PANEL_CARD_CLASS } from "../panel-card-styles";

import { DeleteProjectDialog } from "./dialogs/DeleteProjectDialog";
import { ProjectRenameDialog } from "./dialogs/ProjectRenameDialog";
import { ElementTreeHeader } from "./ElementTreeHeader";
import { ElementTreePanelBody } from "./ElementTreePanelBody";
import { useEditorProjectTemplateMenu } from "./hooks/useEditorProjectTemplateMenu";
import { useProjectMetaActions } from "./hooks/useProjectMetaActions";

interface ElementTreePanelProps {
  elements: EditorElement[];
  isAuthenticated: boolean;
  layerRename: null | { draft: string; elementId: string };
  projectId: string;
  projectName: string;
  /** True while post-quiet persist countdown, or save request in flight */
  saveFooterPending: boolean;
  selectedElementIds: readonly string[];
  setLayerRename: Dispatch<SetStateAction<null | { draft: string; elementId: string }>>;
  user: ApiUser | null;
  /** When set after a canvas selection, switches to the Layers tab and scrolls the row into view. */
  revealLayerListRequest?: null | { elementId: string; requestId: number };
  onAdd: (elementType: ElementType) => void;
  onBuyCredits: () => void;
  onDuplicateLayer: (elementId: string) => void;
  onMoveLayerOrder: (activeIndex: number, overIndex: number) => void;
  onProjectMetaPatched: (patch: { name?: string; updatedAt?: string }) => void;
  onRemove: (elementId: string) => void;
  onRenameLayer: (elementId: string, name: string) => void;
  onSelect: (elementId: string, additive: boolean) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  onDuplicateProject?: () => Promise<void>;
  /** Which layer id is being reordered (for canvas 3D depth: only this layer follows preview Z). */
  onLayerOrderDragActiveIdChange?: (elementId: null | string) => void;
  /** When the user starts/ends reordering layers in the list, the canvas can show a 3D stack preview. */
  onLayerOrderDragChange?: (active: boolean) => void;
  /** Live element order for the canvas while dragging (null = use project state). */
  onLayerOrderPreviewChange?: (elements: EditorElement[] | null) => void;
  onRevealLayerListRequestHandled?: () => void;
}

const ElementTreePanelView = ({
  projectId,
  isAuthenticated,
  saveFooterPending,
  user,
  onProjectMetaPatched,
  projectName,
  elements,
  selectedElementIds,
  onSelect,
  onAdd,
  onBuyCredits,
  onMoveLayerOrder,
  onRemove,
  onDuplicateLayer,
  layerRename,
  setLayerRename,
  onRenameLayer,
  onToggleLayerVisibility,
  revealLayerListRequest = null,
  onRevealLayerListRequestHandled,
  onDuplicateProject,
  onLayerOrderDragChange,
  onLayerOrderPreviewChange,
  onLayerOrderDragActiveIdChange,
}: ElementTreePanelProps) => {
  const projectMeta = useProjectMetaActions({
    projectId,
    isAuthenticated,
    projectName,
    sessionUserId: user?.id,
    onProjectMetaPatched,
    onDuplicateProject,
  });

  const { templateHeaderProps, templateDialogProps } = useEditorProjectTemplateMenu({
    projectId,
    projectName,
  });

  return (
    <div className={cn("pointer-events-none flex h-full min-h-0 flex-col gap-4 bg-transparent text-card-foreground")}>
      <Card className={cn("pointer-events-auto shrink-0", EDITOR_PANEL_CARD_CLASS)} size="sm">
        <ElementTreeHeader
          canDuplicateProject={onDuplicateProject !== undefined}
          deleteProjectSaving={projectMeta.deleteProjectSaving}
          duplicateProjectPending={projectMeta.duplicateProjectPending}
          onDuplicateProjectSelect={projectMeta.handleDuplicateProjectSelect}
          onOpenDeleteProjectSelect={projectMeta.handleOpenDeleteProjectSelect}
          onOpenRenameProjectSelect={projectMeta.handleOpenRenameProjectSelect}
          projectId={projectId}
          projectName={projectName}
          {...templateHeaderProps}
        />
      </Card>

      <div className="pointer-events-none flex min-h-0 flex-1 flex-col">
        <Card
          className={cn(
            "pointer-events-auto flex h-[min(100%,max-content)] max-h-full min-h-0 w-full flex-col overflow-visible",
            EDITOR_PANEL_CARD_CLASS,
          )}
          size="sm"
        >
          <ElementTreePanelBody
            elements={elements}
            isAuthenticated={isAuthenticated}
            layerRename={layerRename}
            onAdd={onAdd}
            onDuplicateLayer={onDuplicateLayer}
            onLayerOrderDragActiveIdChange={onLayerOrderDragActiveIdChange}
            onLayerOrderDragChange={onLayerOrderDragChange}
            onLayerOrderPreviewChange={onLayerOrderPreviewChange}
            onMoveLayerOrder={onMoveLayerOrder}
            onRemove={onRemove}
            onRenameLayer={onRenameLayer}
            onRevealLayerListRequestHandled={onRevealLayerListRequestHandled}
            onSelect={onSelect}
            onToggleLayerVisibility={onToggleLayerVisibility}
            revealLayerListRequest={revealLayerListRequest}
            selectedElementIds={selectedElementIds}
            setLayerRename={setLayerRename}
          />
        </Card>
      </div>

      <Card className={cn("pointer-events-auto shrink-0", EDITOR_PANEL_CARD_CLASS)} size="sm">
        <div className="flex flex-col gap-4 px-4 py-3">
          <InspectorFooter
            isAuthenticated={isAuthenticated}
            onBuyCredits={onBuyCredits}
            saveFooterPending={saveFooterPending}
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
    </div>
  );
};

// Memoized: skips re-render when the layout re-renders but the layer list's inputs
// (elements, selection, handlers) are unchanged.
export const ElementTreePanel = memo(ElementTreePanelView);
