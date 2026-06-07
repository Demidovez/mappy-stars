"use client";

import {
  DndContext,
  DragOverlay,
  closestCenter,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type SensorDescriptor,
  type SensorOptions,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";

import { type EditorElement } from "@/entities/project";

import { LayerRowDragOverlay } from "./LayerRowDragOverlay";
import { SortableLayerRow } from "./SortableLayerRow";

type LayerListTabProps = {
  elements: EditorElement[];
  selectedElementIds: readonly string[];
  sensors: Array<SensorDescriptor<SensorOptions>>;
  layerIds: string[];
  activeDragElement: EditorElement | null;
  registerLayerRowRef: (elementId: string, node: HTMLDivElement | null) => void;
  onSelect: (elementId: string, additive: boolean) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  onDuplicateLayer: (elementId: string) => void;
  onRemove: (elementId: string) => void;
  onOpenRename: (payload: { elementId: string; draft: string }) => void;
  onDragStart: (event: DragStartEvent) => void;
  onDragOver: (event: DragOverEvent) => void;
  onDragEnd: (event: DragEndEvent) => void;
  onDragCancel: () => void;
  t: (key: string) => string;
};

export function LayerListTab({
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
}: LayerListTabProps) {
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <SortableContext items={layerIds} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-2">
          {elements.map((element) => (
            <SortableLayerRow
              key={element.id}
              element={element}
              selectedElementIds={selectedElementIds}
              registerLayerRowRef={registerLayerRowRef}
              onSelect={onSelect}
              onToggleLayerVisibility={onToggleLayerVisibility}
              onDuplicateLayer={onDuplicateLayer}
              onRemove={onRemove}
              onOpenRename={onOpenRename}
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
}
