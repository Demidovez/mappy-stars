"use client";

import { Layers, Plus } from "lucide-react";
import { type Dispatch, type SetStateAction, useCallback, useState } from "react";

import { type EditorElement, type ElementType } from "@/entities/project";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { ScrollArea, Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui";

import { AddElementsTab } from "./AddElementsTab";
import { DeleteProjectDialog } from "./dialogs/DeleteProjectDialog";
import { LayerRenameDialog } from "./dialogs/LayerRenameDialog";
import { ProjectDescriptionDialog } from "./dialogs/ProjectDescriptionDialog";
import { ProjectRenameDialog } from "./dialogs/ProjectRenameDialog";
import { ElementTreeHeader } from "./ElementTreeHeader";
import { useLayerDragAndDrop } from "./hooks/useLayerDragAndDrop";
import { useProjectMetaActions } from "./hooks/useProjectMetaActions";
import { useRevealLayerRow } from "./hooks/useRevealLayerRow";
import { LayerListTab } from "./LayerListTab";

interface ElementTreePanelProps {
  elements: EditorElement[];
  error: null | string;
  feedback: null | string;
  isAuthenticated: boolean;
  layerRename: null | { draft: string; elementId: string };
  /** Shown under the title when non-empty after trim */
  projectDescription: null | string;
  projectId: string;
  projectName: string;
  selectedElementIds: readonly string[];
  setLayerRename: Dispatch<SetStateAction<null | { draft: string; elementId: string }>>;
  /** When set after a canvas selection, switches to the Layers tab and scrolls the row into view. */
  revealLayerListRequest?: null | { elementId: string; requestId: number };
  onAdd: (elementType: ElementType) => void;
  onDuplicateLayer: (elementId: string) => void;
  onMoveLayerOrder: (activeIndex: number, overIndex: number) => void;
  onProjectMetaPatched: (patch: { description?: null | string; name?: string; updatedAt?: string }) => void;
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

export const ElementTreePanel = ({
  projectId,
  isAuthenticated,
  onProjectMetaPatched,
  projectName,
  projectDescription,
  feedback,
  error,
  elements,
  selectedElementIds,
  onSelect,
  onAdd,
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
  const { locale, t } = useLocale();
  const descriptionText = projectDescription?.trim() ?? "";
  const hasDescription = descriptionText.length > 0;
  const hasLayers = elements.length > 0;
  const [panelTab, setPanelTab] = useState<"add" | "layers">("layers");
  const panelTabValue: "add" | "layers" = hasLayers ? panelTab : "add";

  const projectMeta = useProjectMetaActions({
    projectId,
    isAuthenticated,
    locale,
    projectName,
    projectDescription,
    onProjectMetaPatched,
    onDuplicateProject,
    t,
  });

  const dnd = useLayerDragAndDrop({
    elements,
    onSelect,
    onMoveLayerOrder,
    onLayerOrderDragChange,
    onLayerOrderPreviewChange,
    onLayerOrderDragActiveIdChange,
  });

  const { registerLayerRowRef } = useRevealLayerRow({
    revealLayerListRequest,
    hasLayers,
    panelTab,
    setPanelTab,
    onRevealLayerListRequestHandled,
  });

  const handleTabsValueChange = useCallback(
    (value: string) => {
      if (value === "layers" && !hasLayers) {
        return;
      }

      setPanelTab(value as "add" | "layers");
    },
    [hasLayers],
  );

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col border-r border-border transition-colors bg-card text-card-foreground",
      )}
    >
      <ElementTreeHeader
        canDuplicateProject={onDuplicateProject !== undefined}
        deleteProjectSaving={projectMeta.deleteProjectSaving}
        descriptionText={descriptionText}
        duplicateProjectPending={projectMeta.duplicateProjectPending}
        error={error}
        feedback={feedback}
        hasDescription={hasDescription}
        isAuthenticated={isAuthenticated}
        onDuplicateProjectSelect={projectMeta.handleDuplicateProjectSelect}
        onOpenDeleteProjectSelect={projectMeta.handleOpenDeleteProjectSelect}
        onOpenDescriptionSelect={projectMeta.handleOpenDescriptionSelect}
        onOpenRenameProjectSelect={projectMeta.handleOpenRenameProjectSelect}
        projectName={projectName}
        t={t}
      />

      <Tabs
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
        onValueChange={handleTabsValueChange}
        value={panelTabValue}
      >
        <div className="shrink-0 px-4 pt-3 pb-1.5">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger className="flex-1" disabled={!hasLayers} value="layers">
              <Layers aria-hidden className="size-4 shrink-0" />
              {t("layersPanel")}
            </TabsTrigger>
            <TabsTrigger className="flex-1" value="add">
              <Plus aria-hidden className="size-4 shrink-0" />
              {t("editorTabAdd")}
            </TabsTrigger>
          </TabsList>
        </div>

        <ScrollArea className="min-h-0 flex-1 overflow-hidden">
          <TabsContent className="mt-0 px-4 pt-2 pb-4 outline-none" value="layers">
            <LayerListTab
              activeDragElement={dnd.activeDragElement}
              elements={elements}
              layerIds={dnd.layerIds}
              onDragCancel={dnd.handleLayerDragCancel}
              onDragEnd={dnd.handleLayerDragEnd}
              onDragOver={dnd.handleLayerDragOver}
              onDragStart={dnd.handleLayerDragStart}
              onDuplicateLayer={onDuplicateLayer}
              onOpenRename={setLayerRename}
              onRemove={onRemove}
              onSelect={onSelect}
              onToggleLayerVisibility={onToggleLayerVisibility}
              registerLayerRowRef={registerLayerRowRef}
              selectedElementIds={selectedElementIds}
              sensors={dnd.sensors}
              t={t}
            />
          </TabsContent>

          <TabsContent className="mt-0 px-4 pt-2 pb-4 outline-none" value="add">
            <AddElementsTab isAuthenticated={isAuthenticated} onAdd={onAdd} t={t} />
          </TabsContent>
        </ScrollArea>
      </Tabs>

      <LayerRenameDialog
        layerRename={layerRename}
        onRenameLayer={onRenameLayer}
        setLayerRename={setLayerRename}
        t={t}
      />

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

      <ProjectDescriptionDialog
        draft={projectMeta.descriptionDraft}
        error={projectMeta.projectDialogError}
        onCancel={projectMeta.handleDescriptionCancelClick}
        onDraftChange={projectMeta.handleDescriptionDraftChange}
        onOpenChange={projectMeta.handleDescriptionDialogOpenChange}
        onSave={projectMeta.handleDescriptionSaveClick}
        open={projectMeta.descriptionOpen}
        saving={projectMeta.descriptionSaving}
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
    </div>
  );
};
