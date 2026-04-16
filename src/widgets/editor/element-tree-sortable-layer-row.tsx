"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Copy,
  EllipsisVerticalIcon,
  Eye,
  EyeOff,
  PencilLine,
  Trash2,
} from "lucide-react";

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

import { LAYER_TYPE_ICONS } from "./layer-type-icons";

import type { CSSProperties } from "react";

/** Fixed list row height (layers + drag placeholder + overlay) to avoid layout shift on DnD. */
export const LAYER_ROW_HEIGHT_PX = 38;

/** Thinner than default `border` (1px) so layer tiles stay light in the list. */
const LAYER_ROW_BORDER = "border-[0.5px]";

/**
 * Ghost buttons use `transition-all` by default; keep hover feedback on the row via `group`
 * and suppress the extra hover fill on icons so it doesn’t stack with the card hover layer.
 */
const LAYER_ROW_TOOLBAR_BUTTON_CLASS =
  "text-muted-foreground transition-[color] duration-150 ease-out hover:bg-transparent group-hover:text-foreground aria-expanded:bg-transparent dark:hover:bg-transparent dark:aria-expanded:bg-transparent active:translate-y-0";

export type SortableLayerRowProps = {
  element: EditorElement;
  selectedElementIds: readonly string[];
  registerLayerRowRef: (elementId: string, node: HTMLDivElement | null) => void;
  onSelect: (elementId: string, additive: boolean) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  onDuplicateLayer: (elementId: string) => void;
  onRemove: (elementId: string) => void;
  onOpenRename: (payload: { elementId: string; draft: string }) => void;
  t: (key: string) => string;
};

export function SortableLayerRow({
  element,
  selectedElementIds,
  registerLayerRowRef,
  onSelect,
  onToggleLayerVisibility,
  onDuplicateLayer,
  onRemove,
  onOpenRename,
  t,
}: SortableLayerRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: element.id });

  const LayerTypeIcon = LAYER_TYPE_ICONS[element.type];
  const layerVisible = element.visible !== false;
  const isSelected = selectedElementIds.includes(element.id);

  const setWrapperRef = (node: HTMLDivElement | null) => {
    setNodeRef(node);
    registerLayerRowRef(element.id, node);
  };

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setWrapperRef}
      style={style}
      className={cn(
        "min-w-0 cursor-grab",
        isDragging && "relative z-50 cursor-grabbing",
      )}
      {...attributes}
      {...listeners}
    >
      {isDragging ? (
        <div
          className={cn(
            "flex w-full shrink-0 flex-row items-stretch rounded-xl border-border bg-muted/30 py-0 shadow-xs",
            LAYER_ROW_BORDER,
            "outline outline-2 -outline-offset-1 outline-dashed outline-primary/50",
            isSelected && "border-primary/50 bg-muted/60",
          )}
          style={{
            height: LAYER_ROW_HEIGHT_PX,
            minHeight: LAYER_ROW_HEIGHT_PX,
          }}
          aria-hidden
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
                role="button"
                tabIndex={0}
                aria-label={element.name}
                className={cn(
                  "relative z-10 flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-2.5 py-1.5 pr-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                )}
                onClick={(event) =>
                  onSelect(element.id, event.metaKey || event.ctrlKey)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelect(element.id, event.metaKey || event.ctrlKey);
                  }
                }}
              >
                <LayerTypeIcon
                  className={cn(
                    "size-4 shrink-0 text-muted-foreground transition-[color] duration-150 ease-out",
                    !isSelected && "group-hover:text-foreground",
                  )}
                  aria-hidden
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
              <div className="relative z-10 flex shrink-0 items-center pr-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "size-8 shrink-0 text-muted-foreground",
                    LAYER_ROW_TOOLBAR_BUTTON_CLASS,
                  )}
                  aria-label={
                    layerVisible
                      ? t("layerVisibilityHideAriaLabel")
                      : t("layerVisibilityShowAriaLabel")
                  }
                  onClick={(event) => {
                    event.stopPropagation();
                    onToggleLayerVisibility(element.id);
                  }}
                  onPointerDown={(event) => event.stopPropagation()}
                >
                  {layerVisible ? (
                    <Eye className="size-4" aria-hidden />
                  ) : (
                    <EyeOff className="size-4" aria-hidden />
                  )}
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={cn(
                        "size-8 shrink-0 text-muted-foreground",
                        LAYER_ROW_TOOLBAR_BUTTON_CLASS,
                      )}
                      aria-label={t("layerActionsMenuAriaLabel")}
                      onPointerDown={(event) => event.stopPropagation()}
                    >
                      <EllipsisVerticalIcon className="size-4" aria-hidden />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-40">
                    <DropdownMenuItem
                      onSelect={() => onDuplicateLayer(element.id)}
                    >
                      <Copy className="size-4" aria-hidden />
                      {t("duplicateLayer")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() =>
                        onOpenRename({
                          elementId: element.id,
                          draft: element.name,
                        })
                      }
                    >
                      <PencilLine className="size-4" aria-hidden />
                      {t("renameLayer")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => onToggleLayerVisibility(element.id)}
                    >
                      {layerVisible ? (
                        <EyeOff className="size-4" aria-hidden />
                      ) : (
                        <Eye className="size-4" aria-hidden />
                      )}
                      {layerVisible
                        ? t("layerHideFromCanvas")
                        : t("layerShowOnCanvas")}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => onRemove(element.id)}
                    >
                      <Trash2 className="size-4" aria-hidden />
                      {t("delete")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </Card>
          </ContextMenuTrigger>
          <ContextMenuContent className="min-w-40">
            <ContextMenuItem onSelect={() => onDuplicateLayer(element.id)}>
              <Copy className="size-4" aria-hidden />
              {t("duplicateLayer")}
            </ContextMenuItem>
            <ContextMenuItem
              onSelect={() =>
                onOpenRename({
                  elementId: element.id,
                  draft: element.name,
                })
              }
            >
              <PencilLine className="size-4" aria-hidden />
              {t("renameLayer")}
            </ContextMenuItem>
            <ContextMenuItem
              onSelect={() => onToggleLayerVisibility(element.id)}
            >
              {layerVisible ? (
                <EyeOff className="size-4" aria-hidden />
              ) : (
                <Eye className="size-4" aria-hidden />
              )}
              {layerVisible ? t("layerHideFromCanvas") : t("layerShowOnCanvas")}
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuItem
              variant="destructive"
              onSelect={() => onRemove(element.id)}
            >
              <Trash2 className="size-4" aria-hidden />
              {t("delete")}
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      )}
    </div>
  );
}

/** Floating preview while dragging (list slot shows dashed placeholder). */
export function LayerRowDragOverlay({ element }: { element: EditorElement }) {
  const LayerTypeIcon = LAYER_TYPE_ICONS[element.type];
  const layerVisible = element.visible !== false;

  return (
    <Card
      className={cn(
        "pointer-events-none flex shrink-0 cursor-grabbing flex-row items-stretch gap-0 overflow-hidden border-primary/50 py-0 opacity-95 shadow-lg ring-1 ring-primary/25",
        LAYER_ROW_BORDER,
        !layerVisible && "opacity-70",
      )}
      style={{
        height: LAYER_ROW_HEIGHT_PX,
        minHeight: LAYER_ROW_HEIGHT_PX,
      }}
    >
      <div className="flex min-w-0 flex-1 cursor-grabbing items-center gap-2 px-2.5 py-1.5">
        <LayerTypeIcon
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden
        />
        <p className="min-w-0 flex-1 truncate text-sm font-medium leading-tight">
          {element.name}
        </p>
      </div>
    </Card>
  );
}
