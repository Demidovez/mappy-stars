"use client";

import { Layers, Plus } from "lucide-react";
import { type Dispatch, type SetStateAction, useCallback, useState } from "react";

import { type EditorElement, type ElementType } from "@/entities/project";
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui";

import { EditorSimpleBarScroll } from "../ui/EditorSimpleBarScroll";

import { AddElementsTab } from "./AddElementsTab";
import { LayerRenameDialog } from "./dialogs/LayerRenameDialog";
import { useLayerDragAndDrop } from "./hooks/useLayerDragAndDrop";
import { useRevealLayerRow } from "./hooks/useRevealLayerRow";
import { LayerListTab } from "./LayerListTab";

const panelTabTriggerClassName =
  "flex-1 rounded-xl data-active:bg-[#00373e] data-active:text-white data-active:hover:text-white dark:data-active:border-transparent dark:data-active:bg-white dark:data-active:text-[#00373e] dark:data-active:hover:text-[#00373e]";

export type ElementTreePanelTab = "add" | "layers";

interface ElementTreePanelBodyProps {
  elements: EditorElement[];
  isAuthenticated: boolean;
  layerRename: null | { draft: string; elementId: string };
  selectedElementIds: readonly string[];
  setLayerRename: Dispatch<SetStateAction<null | { draft: string; elementId: string }>>;
  forcedTab?: ElementTreePanelTab;
  revealLayerListRequest?: null | { elementId: string; requestId: number };
  showTabs?: boolean;
  touchFriendlyDrag?: boolean;
  onAdd: (elementType: ElementType) => void;
  onDuplicateLayer: (elementId: string) => void;
  onMoveLayerOrder: (activeIndex: number, overIndex: number) => void;
  onRemove: (elementId: string) => void;
  onRenameLayer: (elementId: string, name: string) => void;
  onSelect: (elementId: string, additive: boolean) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  onLayerOrderDragActiveIdChange?: (elementId: null | string) => void;
  onLayerOrderDragChange?: (active: boolean) => void;
  onLayerOrderPreviewChange?: (elements: EditorElement[] | null) => void;
  onRevealLayerListRequestHandled?: () => void;
}

export const ElementTreePanelBody = ({
  isAuthenticated,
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
  onLayerOrderDragChange,
  onLayerOrderPreviewChange,
  onLayerOrderDragActiveIdChange,
  forcedTab,
  showTabs = true,
  touchFriendlyDrag = false,
}: ElementTreePanelBodyProps) => {
  const { t } = useLocale();
  const hasLayers = elements.length > 0;
  const [panelTab, setPanelTab] = useState<ElementTreePanelTab>("layers");
  const resolvedTab: ElementTreePanelTab = forcedTab ?? (hasLayers ? panelTab : "add");
  const panelTabValue: ElementTreePanelTab = hasLayers ? resolvedTab : "add";

  const dnd = useLayerDragAndDrop({
    elements,
    onSelect,
    onMoveLayerOrder,
    onLayerOrderDragChange,
    onLayerOrderPreviewChange,
    onLayerOrderDragActiveIdChange,
    touchFriendlyDrag,
  });

  const { registerLayerRowRef } = useRevealLayerRow({
    revealLayerListRequest,
    hasLayers,
    panelTab: panelTabValue,
    setPanelTab,
    onRevealLayerListRequestHandled,
  });

  const handleTabsValueChange = useCallback(
    (value: string) => {
      if (forcedTab !== undefined) {
        return;
      }

      if (value === "layers" && !hasLayers) {
        return;
      }

      setPanelTab(value as ElementTreePanelTab);
    },
    [forcedTab, hasLayers],
  );

  const handleAddElement = useCallback(
    (elementType: ElementType) => {
      onAdd(elementType);
      setPanelTab("layers");
    },
    [onAdd],
  );

  return (
    <>
      <Tabs
        className={cn(
          "grid h-full min-h-0 w-full",
          showTabs ? "grid-rows-[auto_minmax(0,1fr)]" : "grid-rows-[minmax(0,1fr)]",
        )}
        onValueChange={handleTabsValueChange}
        value={panelTabValue}
      >
        {showTabs ? (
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
        ) : null}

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
              showDragHandle={touchFriendlyDrag}
              t={t}
            />
          </TabsContent>

          <TabsContent className="mt-0 flex-none px-3 pt-1 pb-3 outline-none" value="add">
            <AddElementsTab isAuthenticated={isAuthenticated} onAdd={handleAddElement} t={t} />
          </TabsContent>
        </EditorSimpleBarScroll>
      </Tabs>

      <LayerRenameDialog
        layerRename={layerRename}
        onRenameLayer={onRenameLayer}
        setLayerRename={setLayerRename}
        t={t}
      />
    </>
  );
};

export type { ElementTreePanelBodyProps };
