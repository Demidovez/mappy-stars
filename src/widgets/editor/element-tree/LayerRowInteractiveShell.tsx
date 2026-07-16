"use client";

import { type DraggableSyntheticListeners } from "@dnd-kit/core";
import { GripVertical } from "lucide-react";

import { type EditorElement } from "@/entities/project";
import { cn } from "@/shared/lib/utils";
import { Card, ContextMenu, ContextMenuContent, ContextMenuTrigger } from "@/shared/ui";
import { APP_DROPDOWN_CONTENT_CLASS } from "@/widgets/header/app-dropdown-styles";

import { LAYER_TYPE_ICONS } from "../constants";

import {
  LAYER_ROW_HOVER_COLOR_TRANSITION_CLASS,
  LAYER_ROW_HOVER_FILL_CLASS,
  LAYER_ROW_HOVER_FILL_TRANSITION_CLASS,
  LAYER_ROW_SELECTED_FILL_CLASS,
  LAYER_ROW_SELECTED_FOREGROUND_CLASS,
  resolveLayerRowHeightPx,
} from "./layer-row-metrics";
import { type LayerRowActions } from "./layer-row-types";
import { LayerRowContextItems } from "./LayerRowContextItems";
import { LayerRowToolbar } from "./LayerRowToolbar";

type LayerRowInteractiveShellProps = LayerRowActions & {
  contextMenuOpen: boolean;
  dragListeners: DraggableSyntheticListeners | undefined;
  dropdownMenuOpen: boolean;
  element: EditorElement;
  isSelected: boolean;
  showDragHandle: boolean;
  onContextMenuOpenChange: (open: boolean) => void;
  onDropdownMenuOpenChange: (open: boolean) => void;
  onPointerDownStop: (event: React.PointerEvent) => void;
  onRowClick: (event: React.MouseEvent<HTMLDivElement>) => void;
  onRowKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
  onVisibilityButtonClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  setActivatorNodeRef: (element: HTMLElement | null) => void;
};

export const LayerRowInteractiveShell = ({
  contextMenuOpen,
  dragListeners,
  dropdownMenuOpen,
  element,
  isSelected,
  layerVisible,
  showDragHandle,
  onContextMenuOpenChange,
  onDropdownMenuOpenChange,
  onDuplicate,
  onOpenRename,
  onRemove,
  onToggleVisibility,
  onRowClick,
  onRowKeyDown,
  onPointerDownStop,
  onVisibilityButtonClick,
  setActivatorNodeRef,
}: LayerRowInteractiveShellProps) => {
  const LayerTypeIcon = LAYER_TYPE_ICONS[element.type];
  const rowHeightPx = resolveLayerRowHeightPx(showDragHandle);

  return (
    <ContextMenu onOpenChange={onContextMenuOpenChange} open={contextMenuOpen}>
      <ContextMenuTrigger asChild>
        <Card
          className={cn(
            "group relative isolate flex min-w-0 w-full flex-row items-stretch gap-0 overflow-hidden py-0",
            "shadow-none ring-0",
            isSelected ? LAYER_ROW_SELECTED_FILL_CLASS : "bg-transparent",
            !layerVisible && "opacity-60",
          )}
          style={{
            height: rowHeightPx,
            minHeight: rowHeightPx,
          }}
        >
          {!isSelected ? (
            <div
              aria-hidden
              className={cn(
                "pointer-events-none absolute inset-0 z-0 rounded-[inherit] opacity-0 group-hover:opacity-100",
                LAYER_ROW_HOVER_FILL_CLASS,
                LAYER_ROW_HOVER_FILL_TRANSITION_CLASS,
              )}
            />
          ) : null}
          {showDragHandle ? (
            <button
              aria-label="Drag to reorder layer"
              className="relative z-10 flex size-11 shrink-0 cursor-grab items-center justify-center text-muted-foreground active:cursor-grabbing"
              ref={setActivatorNodeRef}
              type="button"
              {...dragListeners}
            >
              <GripVertical aria-hidden className="size-4" />
            </button>
          ) : null}
          <div
            aria-label={element.name}
            className="relative z-10 flex min-w-0 flex-1 cursor-pointer items-center gap-2 overflow-hidden px-2.5 py-1.5 pr-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            onClick={onRowClick}
            onKeyDown={onRowKeyDown}
            role="button"
            tabIndex={0}
          >
            <LayerTypeIcon
              aria-hidden
              className={cn(
                "size-4 shrink-0",
                isSelected
                  ? LAYER_ROW_SELECTED_FOREGROUND_CLASS
                  : cn("text-muted-foreground group-hover:text-foreground", LAYER_ROW_HOVER_COLOR_TRANSITION_CLASS),
              )}
              {...(element.type === "star-map" ? { selected: isSelected } : {})}
            />
            <p
              className={cn(
                "min-w-0 flex-1 truncate text-sm font-medium leading-tight select-none",
                isSelected
                  ? LAYER_ROW_SELECTED_FOREGROUND_CLASS
                  : cn("text-muted-foreground group-hover:text-foreground", LAYER_ROW_HOVER_COLOR_TRANSITION_CLASS),
              )}
              title={element.name}
            >
              {element.name}
            </p>
          </div>
          <LayerRowToolbar
            dropdownMenuOpen={dropdownMenuOpen}
            isSelected={isSelected}
            layerVisible={layerVisible}
            onDropdownMenuOpenChange={onDropdownMenuOpenChange}
            onDuplicate={onDuplicate}
            onOpenRename={onOpenRename}
            onPointerDownStop={onPointerDownStop}
            onRemove={onRemove}
            onToggleVisibility={onToggleVisibility}
            onVisibilityButtonClick={onVisibilityButtonClick}
          />
        </Card>
      </ContextMenuTrigger>
      <ContextMenuContent className={APP_DROPDOWN_CONTENT_CLASS}>
        <LayerRowContextItems
          layerVisible={layerVisible}
          onDuplicate={onDuplicate}
          onOpenRename={onOpenRename}
          onRemove={onRemove}
          onToggleVisibility={onToggleVisibility}
        />
      </ContextMenuContent>
    </ContextMenu>
  );
};
