"use client";

import { Layers, Plus } from "lucide-react";
import { type Dispatch, type SetStateAction, useCallback, useState } from "react";

import { type EditorElement, type ElementType } from "@/entities/project";
import { type ApiUser } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { Card, Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui";

import { InspectorFooter } from "../inspector/InspectorFooter";
import { EDITOR_PANEL_CARD_CLASS } from "../panel-card-styles";
import { EditorSimpleBarScroll } from "../ui/EditorSimpleBarScroll";

import { AddElementsTab } from "./AddElementsTab";
import { DeleteProjectDialog } from "./dialogs/DeleteProjectDialog";
import { LayerRenameDialog } from "./dialogs/LayerRenameDialog";
import { ProjectRenameDialog } from "./dialogs/ProjectRenameDialog";
import { ElementTreeHeader } from "./ElementTreeHeader";
import { useLayerDragAndDrop } from "./hooks/useLayerDragAndDrop";
import { useProjectMetaActions } from "./hooks/useProjectMetaActions";
import { useRevealLayerRow } from "./hooks/useRevealLayerRow";
import { LayerListTab } from "./LayerListTab";

const panelTabTriggerClassName =
  "flex-1 rounded-xl data-active:bg-[#00373e] data-active:text-white data-active:hover:text-white dark:data-active:border-transparent dark:data-active:bg-white dark:data-active:text-[#00373e] dark:data-active:hover:text-[#00373e]";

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

export const ElementTreePanel = ({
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
  const hasLayers = elements.length > 0;
  const [panelTab, setPanelTab] = useState<"add" | "layers">("layers");
  const panelTabValue: "add" | "layers" = hasLayers ? panelTab : "add";

  const projectMeta = useProjectMetaActions({
    projectId,
    isAuthenticated,
    locale,
    projectName,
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

  const handleAddElement = useCallback(
    (elementType: ElementType) => {
      onAdd(elementType);
      setPanelTab("layers");
    },
    [onAdd],
  );

  return (
    <div className={cn("flex h-full min-h-0 flex-col gap-4 bg-transparent text-card-foreground")}>
      <Card className={cn("shrink-0", EDITOR_PANEL_CARD_CLASS)} size="sm">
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
      </Card>

      <div className="flex min-h-0 flex-1 flex-col">
        <Card
          className={cn(
            "flex h-[min(100%,max-content)] max-h-full min-h-0 w-full flex-col overflow-visible",
            EDITOR_PANEL_CARD_CLASS,
          )}
          size="sm"
        >
          <Tabs
            className="grid h-full min-h-0 w-full grid-rows-[auto_minmax(0,1fr)]"
            onValueChange={handleTabsValueChange}
            value={panelTabValue}
          >
            <div className="px-3 pt-3 pb-0">
              <TabsList className="grid w-full grid-cols-2 rounded-2xl">
                <TabsTrigger className={panelTabTriggerClassName} disabled={!hasLayers} value="layers">
                  <Layers aria-hidden className="size-4 shrink-0" />
                  {t("layersPanel")}
                </TabsTrigger>
                <TabsTrigger className={panelTabTriggerClassName} value="add">
                  <Plus aria-hidden className="size-4 shrink-0" />
                  {t("editorTabAdd")}
                </TabsTrigger>
              </TabsList>
            </div>

            <EditorSimpleBarScroll className="editor-simplebar--layers overscroll-contain" fill="constrained">
              <TabsContent className="mt-0 flex-none px-3 pt-1 pb-3 outline-none" value="layers">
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

              <TabsContent className="mt-0 flex-none px-3 pt-1 pb-3 outline-none" value="add">
                <AddElementsTab isAuthenticated={isAuthenticated} onAdd={handleAddElement} t={t} />
              </TabsContent>
            </EditorSimpleBarScroll>
          </Tabs>
        </Card>
      </div>

      <Card className={cn("shrink-0", EDITOR_PANEL_CARD_CLASS)} size="sm">
        <div className="flex flex-col gap-4 px-4 py-3">
          <InspectorFooter saveFooterPending={saveFooterPending} user={user} />
        </div>
      </Card>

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
