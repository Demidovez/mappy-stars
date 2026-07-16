"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useCallback } from "react";

import { cn } from "@/shared/lib/utils";

import { resolveLayerRowHeightPx } from "./layer-row-metrics";
import { type SortableLayerRowProps } from "./layer-row-types";
import { LayerRowInteractiveShell } from "./LayerRowInteractiveShell";

import type { CSSProperties } from "react";

export type { SortableLayerRowProps } from "./layer-row-types";

export const SortableLayerRow = ({
  contextMenuOpen,
  dropdownMenuOpen,
  element,
  selectedElementIds,
  registerLayerRowRef,
  onContextMenuOpenChange,
  onDropdownMenuOpenChange,
  onSelect,
  onToggleLayerVisibility,
  onDuplicateLayer,
  onRemove,
  onOpenRename,
  showDragHandle = false,
}: SortableLayerRowProps) => {
  const { attributes, listeners, setActivatorNodeRef, setNodeRef, transform, transition, isDragging } = useSortable({
    id: element.id,
  });

  const layerVisible = element.visible !== false;
  const isSelected = selectedElementIds.includes(element.id);

  const setWrapperRef = useCallback(
    (node: HTMLDivElement | null) => {
      setNodeRef(node);
      registerLayerRowRef(element.id, node);
    },
    [setNodeRef, registerLayerRowRef, element.id],
  );

  const handleRowClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      onSelect(element.id, event.metaKey || event.ctrlKey);
    },
    [onSelect, element.id],
  );

  const handleRowKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSelect(element.id, event.metaKey || event.ctrlKey);
      }
    },
    [onSelect, element.id],
  );

  const handleVisibilityButtonClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      onToggleLayerVisibility(element.id);
    },
    [onToggleLayerVisibility, element.id],
  );

  const handlePointerDownStopPropagation = useCallback((event: React.PointerEvent) => {
    event.stopPropagation();
  }, []);

  const handleDuplicateLayerSelect = useCallback(() => {
    onDuplicateLayer(element.id);
  }, [onDuplicateLayer, element.id]);

  const handleOpenRenameSelect = useCallback(() => {
    onOpenRename({
      elementId: element.id,
      draft: element.name,
    });
  }, [onOpenRename, element.id, element.name]);

  const handleToggleVisibilitySelect = useCallback(() => {
    onToggleLayerVisibility(element.id);
  }, [onToggleLayerVisibility, element.id]);

  const handleRemoveSelect = useCallback(() => {
    onRemove(element.id);
  }, [onRemove, element.id]);

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const rowHeightPx = resolveLayerRowHeightPx(showDragHandle);

  return (
    <div
      className={cn("min-w-0", !showDragHandle && "cursor-grab", isDragging && "relative z-50 cursor-grabbing")}
      ref={setWrapperRef}
      style={style}
      {...(!showDragHandle ? { ...attributes, ...listeners } : attributes)}
    >
      {isDragging ? (
        <div
          aria-hidden
          className={cn(
            "flex w-full shrink-0 flex-row items-stretch rounded-xl py-0 shadow-none",
            isSelected ? "bg-primary/15" : "bg-transparent",
            "outline-2 -outline-offset-1 outline-dashed outline-primary/50",
          )}
          style={{
            height: rowHeightPx,
            minHeight: rowHeightPx,
          }}
        />
      ) : (
        <LayerRowInteractiveShell
          contextMenuOpen={contextMenuOpen}
          dragListeners={listeners}
          dropdownMenuOpen={dropdownMenuOpen}
          element={element}
          isSelected={isSelected}
          layerVisible={layerVisible}
          onContextMenuOpenChange={onContextMenuOpenChange}
          onDropdownMenuOpenChange={onDropdownMenuOpenChange}
          onDuplicate={handleDuplicateLayerSelect}
          onOpenRename={handleOpenRenameSelect}
          onPointerDownStop={handlePointerDownStopPropagation}
          onRemove={handleRemoveSelect}
          onRowClick={handleRowClick}
          onRowKeyDown={handleRowKeyDown}
          onToggleVisibility={handleToggleVisibilitySelect}
          onVisibilityButtonClick={handleVisibilityButtonClick}
          setActivatorNodeRef={setActivatorNodeRef}
          showDragHandle={showDragHandle}
        />
      )}
    </div>
  );
};
