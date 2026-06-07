"use client";

import { type EditorElement } from "@/entities/project";
import { cn } from "@/shared/lib/utils";
import { Card } from "@/shared/ui";

import { LAYER_TYPE_ICONS } from "../layer-type-icons";

import { LAYER_ROW_BORDER, LAYER_ROW_HEIGHT_PX } from "./layer-row-metrics";

/** Floating preview while dragging (list slot shows dashed placeholder). */
export const LayerRowDragOverlay = ({ element }: { element: EditorElement }) => {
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
        <LayerTypeIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <p className="min-w-0 flex-1 truncate text-sm font-medium leading-tight">{element.name}</p>
      </div>
    </Card>
  );
};
