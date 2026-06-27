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
  LAYER_ROW_HEIGHT_PX,
  LAYER_ROW_HOVER_COLOR_TRANSITION_CLASS,
  LAYER_ROW_HOVER_FILL_TRANSITION_CLASS,
} from "./layer-row-metrics";

import type { CSSProperties } from "react";

const LAYER_ROW_TOOLBAR_BUTTON_BASE_CLASS = "shrink-0 rounded-lg active:translate-y-0";

const LAYER_ROW_TOOLBAR_BUTTON_SELECTED_CLASS =
  "text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground active:bg-primary-foreground/15 aria-expanded:bg-primary-foreground/10 group-hover:text-primary-foreground aria-expanded:text-primary-foreground";

const LAYER_ROW_TOOLBAR_BUTTON_DEFAULT_CLASS =
  "text-muted-foreground hover:bg-[#00373e]/10 hover:text-foreground active:bg-[#00373e]/15 aria-expanded:bg-[#00373e]/10 group-hover:text-foreground dark:hover:bg-foreground/10 dark:active:bg-foreground/15 dark:aria-expanded:bg-foreground/10";

export type SortableLayerRowProps = {
  contextMenuOpen: boolean;
  dropdownMenuOpen: boolean;
  element: EditorElement;
  selectedElementIds: readonly string[];
  onContextMenuOpenChange: (open: boolean) => void;
  onDropdownMenuOpenChange: (open: boolean) => void;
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
  dropdownMenuOpen,
  isSelected,
  layerVisible,
  onDropdownMenuOpenChange,
  onDuplicate,
  onOpenRename,
  onPointerDownStop,
  onRemove,
  onToggleVisibility,
  onVisibilityButtonClick,
  t,
}: LayerRowActions & {
  dropdownMenuOpen: boolean;
  isSelected: boolean;
  onDropdownMenuOpenChange: (open: boolean) => void;
  onPointerDownStop: (event: React.PointerEvent) => void;
  onVisibilityButtonClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
}) => (
  <div className="relative z-10 flex shrink-0 items-center gap-0 pr-1">
    <Button
      aria-label={layerVisible ? t("layerVisibilityHideAriaLabel") : t("layerVisibilityShowAriaLabel")}
      className={cn(
        LAYER_ROW_TOOLBAR_BUTTON_BASE_CLASS,
        isSelected ? LAYER_ROW_TOOLBAR_BUTTON_SELECTED_CLASS : LAYER_ROW_TOOLBAR_BUTTON_DEFAULT_CLASS,
      )}
      onClick={onVisibilityButtonClick}
      onPointerDown={onPointerDownStop}
      size="icon-xs"
      type="button"
      variant="ghost"
    >
      {layerVisible ? <Eye aria-hidden className="size-3.5" /> : <EyeOff aria-hidden className="size-3.5" />}
    </Button>
    <DropdownMenu onOpenChange={onDropdownMenuOpenChange} open={dropdownMenuOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={t("layerActionsMenuAriaLabel")}
          className={cn(
            LAYER_ROW_TOOLBAR_BUTTON_BASE_CLASS,
            isSelected ? LAYER_ROW_TOOLBAR_BUTTON_SELECTED_CLASS : LAYER_ROW_TOOLBAR_BUTTON_DEFAULT_CLASS,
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
        <ContextMenu onOpenChange={onContextMenuOpenChange} open={contextMenuOpen}>
          <ContextMenuTrigger asChild>
            <Card
              className={cn(
                "group relative isolate flex min-w-0 w-full flex-row items-stretch gap-0 overflow-hidden py-0",
                "shadow-none ring-0",
                isSelected ? "bg-primary hover:bg-primary" : "bg-transparent",
                !layerVisible && "opacity-60",
              )}
              style={{
                height: LAYER_ROW_HEIGHT_PX,
                minHeight: LAYER_ROW_HEIGHT_PX,
              }}
            >
              {!isSelected ? (
                <div
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute inset-0 z-0 rounded-[inherit] bg-black/5 opacity-0 group-hover:opacity-100",
                    LAYER_ROW_HOVER_FILL_TRANSITION_CLASS,
                  )}
                />
              ) : null}
              <div
                aria-label={element.name}
                className="relative z-10 flex min-w-0 flex-1 cursor-pointer items-center gap-2 overflow-hidden px-2.5 py-1.5 pr-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                onClick={handleRowClick}
                onKeyDown={handleRowKeyDown}
                role="button"
                tabIndex={0}
              >
                <LayerTypeIcon
                  aria-hidden
                  className={cn(
                    "size-4 shrink-0",
                    isSelected
                      ? "text-primary-foreground"
                      : cn("text-muted-foreground group-hover:text-foreground", LAYER_ROW_HOVER_COLOR_TRANSITION_CLASS),
                  )}
                  {...(element.type === "star-map" ? { selected: isSelected } : {})}
                />
                <p
                  className={cn(
                    "min-w-0 flex-1 truncate text-sm font-medium leading-tight select-none",
                    isSelected
                      ? "text-primary-foreground"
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
