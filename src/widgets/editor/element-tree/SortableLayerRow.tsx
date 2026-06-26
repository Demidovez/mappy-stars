"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Copy, EllipsisVerticalIcon, Eye, EyeOff, PencilLine, Trash2 } from "lucide-react";
import { useCallback } from "react";

import { type EditorElement } from "@/entities/project";
import { cn } from "@/shared/lib/utils";
import {
  Button,
  Card,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui";
import {
  APP_DROPDOWN_CONTENT_CLASS,
  APP_DROPDOWN_DESTRUCTIVE_MENU_ITEM_CLASS,
  APP_DROPDOWN_MENU_ITEM_CLASS,
} from "@/widgets/header/app-dropdown-styles";

import { LAYER_TYPE_ICONS } from "../constants";

import {
  LAYER_ROW_COLOR_TRANSITION_CLASS,
  LAYER_ROW_FILL_TRANSITION_CLASS,
  LAYER_ROW_HEIGHT_PX,
} from "./layer-row-metrics";

import type { CSSProperties } from "react";

/**
 * Ghost buttons use `transition-all` by default; keep hover feedback on the row via `group`
 * and suppress the extra hover fill on icons so it doesn't stack with the card hover layer.
 */
const LAYER_ROW_TOOLBAR_BUTTON_CLASS =
  "shrink-0 transition-colors duration-150 ease-out hover:bg-transparent aria-expanded:bg-transparent dark:hover:bg-transparent dark:aria-expanded:bg-transparent active:translate-y-0";

export type SortableLayerRowProps = {
  element: EditorElement;
  selectedElementIds: readonly string[];
  onDuplicateLayer: (elementId: string) => void;
  onOpenRename: (payload: { draft: string; elementId: string }) => void;
  onRemove: (elementId: string) => void;
  onSelect: (elementId: string, additive: boolean) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  registerLayerRowRef: (elementId: string, node: HTMLDivElement | null) => void;
  t: (key: string) => string;
};

type LayerRowActions = {
  layerVisible: boolean;
  onDuplicate: () => void;
  onOpenRename: () => void;
  onRemove: () => void;
  onToggleVisibility: () => void;
  t: (key: string) => string;
};

const LayerRowToolbar = ({
  isSelected,
  layerVisible,
  onDuplicate,
  onOpenRename,
  onPointerDownStop,
  onRemove,
  onToggleVisibility,
  onVisibilityButtonClick,
  t,
}: LayerRowActions & {
  isSelected: boolean;
  onPointerDownStop: (event: React.PointerEvent) => void;
  onVisibilityButtonClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
}) => (
  <div className="relative z-10 flex shrink-0 items-center pr-1">
    <Button
      aria-label={layerVisible ? t("layerVisibilityHideAriaLabel") : t("layerVisibilityShowAriaLabel")}
      className={cn(
        LAYER_ROW_TOOLBAR_BUTTON_CLASS,
        isSelected
          ? "text-primary-foreground/80 hover:text-primary-foreground group-hover:text-primary-foreground aria-expanded:text-primary-foreground"
          : "text-muted-foreground group-hover:text-foreground",
      )}
      onClick={onVisibilityButtonClick}
      onPointerDown={onPointerDownStop}
      size="icon-xs"
      type="button"
      variant="ghost"
    >
      {layerVisible ? <Eye aria-hidden className="size-3.5" /> : <EyeOff aria-hidden className="size-3.5" />}
    </Button>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={t("layerActionsMenuAriaLabel")}
          className={cn(
            LAYER_ROW_TOOLBAR_BUTTON_CLASS,
            isSelected
              ? "text-primary-foreground/80 hover:text-primary-foreground group-hover:text-primary-foreground aria-expanded:text-primary-foreground"
              : "text-muted-foreground group-hover:text-foreground",
          )}
          onPointerDown={onPointerDownStop}
          size="icon-xs"
          type="button"
          variant="ghost"
        >
          <EllipsisVerticalIcon aria-hidden className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={APP_DROPDOWN_CONTENT_CLASS} sideOffset={8}>
        <DropdownMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={onDuplicate}>
          <Copy aria-hidden className="size-4" />
          {t("duplicateLayer")}
        </DropdownMenuItem>
        <DropdownMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={onOpenRename}>
          <PencilLine aria-hidden className="size-4" />
          {t("renameLayer")}
        </DropdownMenuItem>
        <DropdownMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={onToggleVisibility}>
          {layerVisible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
          {layerVisible ? t("layerHideFromCanvas") : t("layerShowOnCanvas")}
        </DropdownMenuItem>
        <DropdownMenuItem
          className={APP_DROPDOWN_DESTRUCTIVE_MENU_ITEM_CLASS}
          onSelect={onRemove}
          variant="destructive"
        >
          <Trash2 aria-hidden className="size-4" />
          {t("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
);

const LayerRowContextItems = ({
  layerVisible,
  onDuplicate,
  onOpenRename,
  onRemove,
  onToggleVisibility,
  t,
}: LayerRowActions) => (
  <>
    <ContextMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={onDuplicate}>
      <Copy aria-hidden className="size-4" />
      {t("duplicateLayer")}
    </ContextMenuItem>
    <ContextMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={onOpenRename}>
      <PencilLine aria-hidden className="size-4" />
      {t("renameLayer")}
    </ContextMenuItem>
    <ContextMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={onToggleVisibility}>
      {layerVisible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
      {layerVisible ? t("layerHideFromCanvas") : t("layerShowOnCanvas")}
    </ContextMenuItem>
    <ContextMenuItem className={APP_DROPDOWN_DESTRUCTIVE_MENU_ITEM_CLASS} onSelect={onRemove} variant="destructive">
      <Trash2 aria-hidden className="size-4" />
      {t("delete")}
    </ContextMenuItem>
  </>
);

export const SortableLayerRow = ({
  element,
  selectedElementIds,
  registerLayerRowRef,
  onSelect,
  onToggleLayerVisibility,
  onDuplicateLayer,
  onRemove,
  onOpenRename,
  t,
}: SortableLayerRowProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: element.id });
  const LayerTypeIcon = LAYER_TYPE_ICONS[element.type];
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

  return (
    <div
      className={cn("min-w-0 cursor-grab", isDragging && "relative z-50 cursor-grabbing")}
      ref={setWrapperRef}
      style={style}
      {...attributes}
      {...listeners}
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
            height: LAYER_ROW_HEIGHT_PX,
            minHeight: LAYER_ROW_HEIGHT_PX,
          }}
        />
      ) : (
        <ContextMenu>
          <ContextMenuTrigger asChild>
            <Card
              className={cn(
                "group relative isolate flex min-w-0 w-full flex-row items-stretch gap-0 overflow-hidden bg-transparent py-0",
                "shadow-none ring-0",
                !layerVisible && "opacity-60",
              )}
              style={{
                height: LAYER_ROW_HEIGHT_PX,
                minHeight: LAYER_ROW_HEIGHT_PX,
              }}
            >
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-0 z-0 rounded-[inherit] bg-primary",
                  LAYER_ROW_FILL_TRANSITION_CLASS,
                  isSelected ? "opacity-100" : "opacity-0",
                )}
              />
              {!isSelected ? (
                <div
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute inset-0 z-0 rounded-[inherit] bg-black/5 opacity-0 group-hover:opacity-100",
                    LAYER_ROW_FILL_TRANSITION_CLASS,
                  )}
                />
              ) : null}
              <div
                aria-label={element.name}
                className={cn(
                  "relative z-10 flex min-w-0 flex-1 cursor-pointer items-center gap-2 overflow-hidden px-2.5 py-1.5 pr-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                  LAYER_ROW_COLOR_TRANSITION_CLASS,
                )}
                onClick={handleRowClick}
                onKeyDown={handleRowKeyDown}
                role="button"
                tabIndex={0}
              >
                <LayerTypeIcon
                  aria-hidden
                  className={cn(
                    "size-4 shrink-0",
                    LAYER_ROW_COLOR_TRANSITION_CLASS,
                    isSelected ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground",
                  )}
                />
                <p
                  className={cn(
                    "min-w-0 flex-1 truncate text-sm font-medium leading-tight select-none",
                    LAYER_ROW_COLOR_TRANSITION_CLASS,
                    isSelected ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground",
                  )}
                  title={element.name}
                >
                  {element.name}
                </p>
              </div>
              <LayerRowToolbar
                isSelected={isSelected}
                layerVisible={layerVisible}
                onDuplicate={handleDuplicateLayerSelect}
                onOpenRename={handleOpenRenameSelect}
                onPointerDownStop={handlePointerDownStopPropagation}
                onRemove={handleRemoveSelect}
                onToggleVisibility={handleToggleVisibilitySelect}
                onVisibilityButtonClick={handleVisibilityButtonClick}
                t={t}
              />
            </Card>
          </ContextMenuTrigger>
          <ContextMenuContent className={APP_DROPDOWN_CONTENT_CLASS}>
            <LayerRowContextItems
              layerVisible={layerVisible}
              onDuplicate={handleDuplicateLayerSelect}
              onOpenRename={handleOpenRenameSelect}
              onRemove={handleRemoveSelect}
              onToggleVisibility={handleToggleVisibilitySelect}
              t={t}
            />
          </ContextMenuContent>
        </ContextMenu>
      )}
    </div>
  );
};
