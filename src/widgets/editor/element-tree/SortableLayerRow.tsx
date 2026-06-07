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
  ContextMenuSeparator,
  ContextMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui";

import { LAYER_TYPE_ICONS } from "../layer-type-icons";

import { LAYER_ROW_BORDER, LAYER_ROW_HEIGHT_PX } from "./layer-row-metrics";

import type { CSSProperties } from "react";

/**
 * Ghost buttons use `transition-all` by default; keep hover feedback on the row via `group`
 * and suppress the extra hover fill on icons so it doesn't stack with the card hover layer.
 */
const LAYER_ROW_TOOLBAR_BUTTON_CLASS =
  "text-muted-foreground transition-[color] duration-150 ease-out hover:bg-transparent group-hover:text-foreground aria-expanded:bg-transparent dark:hover:bg-transparent dark:aria-expanded:bg-transparent active:translate-y-0";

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
  layerVisible,
  onDuplicate,
  onOpenRename,
  onPointerDownStop,
  onRemove,
  onToggleVisibility,
  onVisibilityButtonClick,
  t,
}: LayerRowActions & {
  onPointerDownStop: (event: React.PointerEvent) => void;
  onVisibilityButtonClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
}) => (
  <div className="relative z-10 flex shrink-0 items-center pr-1.5">
    <Button
      aria-label={layerVisible ? t("layerVisibilityHideAriaLabel") : t("layerVisibilityShowAriaLabel")}
      className={cn("size-8 shrink-0 text-muted-foreground", LAYER_ROW_TOOLBAR_BUTTON_CLASS)}
      onClick={onVisibilityButtonClick}
      onPointerDown={onPointerDownStop}
      size="icon"
      type="button"
      variant="ghost"
    >
      {layerVisible ? <Eye aria-hidden className="size-4" /> : <EyeOff aria-hidden className="size-4" />}
    </Button>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={t("layerActionsMenuAriaLabel")}
          className={cn("size-8 shrink-0 text-muted-foreground", LAYER_ROW_TOOLBAR_BUTTON_CLASS)}
          onPointerDown={onPointerDownStop}
          size="icon"
          type="button"
          variant="ghost"
        >
          <EllipsisVerticalIcon aria-hidden className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuItem onSelect={onDuplicate}>
          <Copy aria-hidden className="size-4" />
          {t("duplicateLayer")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onOpenRename}>
          <PencilLine aria-hidden className="size-4" />
          {t("renameLayer")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onToggleVisibility}>
          {layerVisible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
          {layerVisible ? t("layerHideFromCanvas") : t("layerShowOnCanvas")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onRemove} variant="destructive">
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
    <ContextMenuItem onSelect={onDuplicate}>
      <Copy aria-hidden className="size-4" />
      {t("duplicateLayer")}
    </ContextMenuItem>
    <ContextMenuItem onSelect={onOpenRename}>
      <PencilLine aria-hidden className="size-4" />
      {t("renameLayer")}
    </ContextMenuItem>
    <ContextMenuItem onSelect={onToggleVisibility}>
      {layerVisible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
      {layerVisible ? t("layerHideFromCanvas") : t("layerShowOnCanvas")}
    </ContextMenuItem>
    <ContextMenuSeparator />
    <ContextMenuItem onSelect={onRemove} variant="destructive">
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
            "flex w-full shrink-0 flex-row items-stretch rounded-xl border-border bg-muted/30 py-0 shadow-xs",
            LAYER_ROW_BORDER,
            "outline-2 -outline-offset-1 outline-dashed outline-primary/50",
            isSelected && "border-primary/50 bg-muted/60",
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
                "group relative isolate flex shrink-0 flex-row items-stretch gap-0 overflow-hidden border-border bg-card py-0",
                LAYER_ROW_BORDER,
                "shadow-none",
                !isSelected && [
                  "before:pointer-events-none before:absolute before:inset-0 before:z-0 before:rounded-[inherit]",
                  "before:bg-accent/30 before:opacity-0 before:transition-opacity before:duration-200 before:ease-out",
                  "hover:before:opacity-100",
                ],
                isSelected && "border-primary/50 bg-muted/60",
                !layerVisible && "opacity-60",
              )}
              style={{
                height: LAYER_ROW_HEIGHT_PX,
                minHeight: LAYER_ROW_HEIGHT_PX,
              }}
            >
              <div
                aria-label={element.name}
                className={cn(
                  "relative z-10 flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-2.5 py-1.5 pr-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                )}
                onClick={handleRowClick}
                onKeyDown={handleRowKeyDown}
                role="button"
                tabIndex={0}
              >
                <LayerTypeIcon
                  aria-hidden
                  className={cn(
                    "size-4 shrink-0 text-muted-foreground transition-[color] duration-150 ease-out",
                    !isSelected && "group-hover:text-foreground",
                  )}
                />
                <p
                  className={cn(
                    "min-w-0 flex-1 truncate text-sm font-medium leading-tight transition-[color] duration-150 ease-out",
                    !isSelected && "group-hover:text-foreground",
                  )}
                >
                  {element.name}
                </p>
              </div>
              <LayerRowToolbar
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
          <ContextMenuContent className="min-w-40">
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
