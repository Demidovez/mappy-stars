"use client";

import { Layers, Plus } from "lucide-react";
import { useCallback, useState, type Dispatch, type SetStateAction } from "react";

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
  projectId: string;
  isAuthenticated: boolean;
  onProjectMetaPatched: (patch: { name?: string; description?: string | null; updatedAt?: string }) => void;
  projectName: string;
  /** Shown under the title when non-empty after trim */
  projectDescription: string | null;
  feedback: string | null;
  error: string | null;
  elements: EditorElement[];
  selectedElementIds: readonly string[];
  onSelect: (elementId: string, additive: boolean) => void;
  onAdd: (elementType: ElementType) => void;
  onMoveLayerOrder: (activeIndex: number, overIndex: number) => void;
  onRemove: (elementId: string) => void;
  onDuplicateLayer: (elementId: string) => void;
  layerRename: { elementId: string; draft: string } | null;
  setLayerRename: Dispatch<SetStateAction<{ elementId: string; draft: string } | null>>;
  onRenameLayer: (elementId: string, name: string) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  /** When set after a canvas selection, switches to the Layers tab and scrolls the row into view. */
  revealLayerListRequest?: { elementId: string; requestId: number } | null;
  onRevealLayerListRequestHandled?: () => void;
  onDuplicateProject?: () => Promise<void>;
  /** When the user starts/ends reordering layers in the list, the canvas can show a 3D stack preview. */
  onLayerOrderDragChange?: (active: boolean) => void;
  /** Live element order for the canvas while dragging (null = use project state). */
  onLayerOrderPreviewChange?: (elements: EditorElement[] | null) => void;
  /** Which layer id is being reordered (for canvas 3D depth: only this layer follows preview Z). */
  onLayerOrderDragActiveIdChange?: (elementId: string | null) => void;
}

export function ElementTreePanel({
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
}: ElementTreePanelProps) {
  const { t } = useLocale();
  const descriptionText = projectDescription?.trim() ?? "";
  const hasDescription = descriptionText.length > 0;
  const hasLayers = elements.length > 0;
  const [panelTab, setPanelTab] = useState<"layers" | "add">("layers");
  const panelTabValue: "layers" | "add" = hasLayers ? panelTab : "add";

  const projectMeta = useProjectMetaActions({
    projectId,
    isAuthenticated,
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

      setPanelTab(value as "layers" | "add");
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
        projectName={projectName}
        descriptionText={descriptionText}
        hasDescription={hasDescription}
        isAuthenticated={isAuthenticated}
        feedback={feedback}
        error={error}
        canDuplicateProject={onDuplicateProject != null}
        duplicateProjectPending={projectMeta.duplicateProjectPending}
        deleteProjectSaving={projectMeta.deleteProjectSaving}
        onDuplicateProjectSelect={projectMeta.handleDuplicateProjectSelect}
        onOpenRenameProjectSelect={projectMeta.handleOpenRenameProjectSelect}
        onOpenDescriptionSelect={projectMeta.handleOpenDescriptionSelect}
        onOpenDeleteProjectSelect={projectMeta.handleOpenDeleteProjectSelect}
        t={t}
      />

      <Tabs
        value={panelTabValue}
        onValueChange={handleTabsValueChange}
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <div className="shrink-0 px-4 pt-3 pb-1.5">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="layers" className="flex-1" disabled={!hasLayers}>
              <Layers className="size-4 shrink-0" aria-hidden />
              {t("layersPanel")}
            </TabsTrigger>
            <TabsTrigger value="add" className="flex-1">
              <Plus className="size-4 shrink-0" aria-hidden />
              {t("editorTabAdd")}
            </TabsTrigger>
          </TabsList>
        </div>

        <ScrollArea className="min-h-0 flex-1 overflow-hidden">
          <TabsContent value="layers" className="mt-0 px-4 pt-2 pb-4 outline-none">
            <LayerListTab
              elements={elements}
              selectedElementIds={selectedElementIds}
              sensors={dnd.sensors}
              layerIds={dnd.layerIds}
              activeDragElement={dnd.activeDragElement}
              registerLayerRowRef={registerLayerRowRef}
              onSelect={onSelect}
              onToggleLayerVisibility={onToggleLayerVisibility}
              onDuplicateLayer={onDuplicateLayer}
              onRemove={onRemove}
              onOpenRename={setLayerRename}
              onDragStart={dnd.handleLayerDragStart}
              onDragOver={dnd.handleLayerDragOver}
              onDragEnd={dnd.handleLayerDragEnd}
              onDragCancel={dnd.handleLayerDragCancel}
              t={t}
            />
          </TabsContent>

          <TabsContent value="add" className="mt-0 px-4 pt-2 pb-4 outline-none">
            <AddElementsTab isAuthenticated={isAuthenticated} onAdd={onAdd} t={t} />
          </TabsContent>
        </ScrollArea>
      </Tabs>

      <LayerRenameDialog
        layerRename={layerRename}
        setLayerRename={setLayerRename}
        onRenameLayer={onRenameLayer}
        t={t}
      />

      <ProjectRenameDialog
        open={projectMeta.renameOpen}
        name={projectMeta.renameName}
        saving={projectMeta.renameSaving}
        error={projectMeta.projectDialogError}
        onOpenChange={projectMeta.handleRenameProjectDialogOpenChange}
        onNameChange={projectMeta.handleRenameProjectNameChange}
        onCancel={projectMeta.handleRenameProjectCancelClick}
        onSave={projectMeta.handleRenameProjectSaveClick}
        t={t}
      />

      <ProjectDescriptionDialog
        open={projectMeta.descriptionOpen}
        draft={projectMeta.descriptionDraft}
        saving={projectMeta.descriptionSaving}
        error={projectMeta.projectDialogError}
        onOpenChange={projectMeta.handleDescriptionDialogOpenChange}
        onDraftChange={projectMeta.handleDescriptionDraftChange}
        onCancel={projectMeta.handleDescriptionCancelClick}
        onSave={projectMeta.handleDescriptionSaveClick}
        t={t}
      />

      <DeleteProjectDialog
        open={projectMeta.deleteProjectDialogOpen}
        saving={projectMeta.deleteProjectSaving}
        error={projectMeta.deleteProjectError}
        onOpenChange={projectMeta.handleDeleteProjectDialogOpenChange}
        onCancel={projectMeta.handleDeleteProjectCancelClick}
        onConfirm={projectMeta.handleDeleteProjectConfirmClick}
        t={t}
      />
    </div>
  );
}
