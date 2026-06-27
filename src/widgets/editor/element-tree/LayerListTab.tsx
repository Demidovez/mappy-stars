"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  type SensorDescriptor,
  type SensorOptions,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";

import { type EditorElement } from "@/entities/project";

import { useExclusiveLayerRowMenu } from "./hooks/useExclusiveLayerRowMenu";
import { LayerRowDragOverlay } from "./LayerRowDragOverlay";
import { SortableLayerRow } from "./SortableLayerRow";

type LayerListTabProps = {
  activeDragElement: EditorElement | null;
  elements: EditorElement[];
  layerIds: string[];
  selectedElementIds: readonly string[];
  sensors: Array<SensorDescriptor<SensorOptions>>;
  showDragHandle?: boolean;
  onDragCancel: () => void;
  onDragEnd: (event: DragEndEvent) => void;
  onDragOver: (event: DragOverEvent) => void;
  onDragStart: (event: DragStartEvent) => void;
  onDuplicateLayer: (elementId: string) => void;
  onOpenRename: (payload: { draft: string; elementId: string }) => void;
  onRemove: (elementId: string) => void;
  onSelect: (elementId: string, additive: boolean) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  registerLayerRowRef: (elementId: string, node: HTMLDivElement | null) => void;
  t: (key: string) => string;
};

export const LayerListTab = ({
  elements,
  selectedElementIds,
  sensors,
  layerIds,
  activeDragElement,
  registerLayerRowRef,
  onSelect,
  onToggleLayerVisibility,
  onDuplicateLayer,
  onRemove,
  onOpenRename,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDragCancel,
  t,
  showDragHandle = false,
}: LayerListTabProps) => {
  const { createOpenChangeHandler, isMenuOpen } = useExclusiveLayerRowMenu();

  return (
    <DndContext
      collisionDetection={closestCenter}
      onDragCancel={onDragCancel}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDragStart={onDragStart}
      sensors={sensors}
    >
      <SortableContext items={layerIds} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-1">
          {elements.map((element) => (
            <SortableLayerRow
              contextMenuOpen={isMenuOpen(element.id, "context")}
              dropdownMenuOpen={isMenuOpen(element.id, "dropdown")}
              element={element}
              key={element.id}
              onContextMenuOpenChange={createOpenChangeHandler(element.id, "context")}
              onDropdownMenuOpenChange={createOpenChangeHandler(element.id, "dropdown")}
              onDuplicateLayer={onDuplicateLayer}
              onOpenRename={onOpenRename}
              onRemove={onRemove}
              onSelect={onSelect}
              onToggleLayerVisibility={onToggleLayerVisibility}
              registerLayerRowRef={registerLayerRowRef}
              selectedElementIds={selectedElementIds}
              showDragHandle={showDragHandle}
              t={t}
            />
          ))}
        </div>
      </SortableContext>
      <DragOverlay dropAnimation={null}>
        {activeDragElement ? <LayerRowDragOverlay element={activeDragElement} /> : null}
      </DragOverlay>
    </DndContext>
  );
};
