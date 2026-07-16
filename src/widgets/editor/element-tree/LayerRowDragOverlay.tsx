"use client";

import { type EditorElement } from "@/entities/project";
import { cn } from "@/shared/lib/utils";
import { Card } from "@/shared/ui";

import { LAYER_TYPE_ICONS } from "../constants";

import { resolveLayerRowHeightPx } from "./layer-row-metrics";

/** Floating preview while dragging (list slot shows dashed placeholder). */
export const LayerRowDragOverlay = ({
  element,
  showDragHandle = false,
}: {
  element: EditorElement;
  showDragHandle?: boolean;
}) => {
  const LayerTypeIcon = LAYER_TYPE_ICONS[element.type];
  const layerVisible = element.visible !== false;
  const rowHeightPx = resolveLayerRowHeightPx(showDragHandle);

  return (
    <Card
      className={cn(
        "pointer-events-none flex shrink-0 cursor-grabbing flex-row items-stretch gap-0 overflow-hidden bg-card py-0 text-card-foreground shadow-lg ring-0",
        !layerVisible && "opacity-70",
      )}
      style={{
        height: rowHeightPx,
        minHeight: rowHeightPx,
      }}
    >
      <div className="flex min-w-0 flex-1 cursor-grabbing items-center gap-2 px-2.5 py-1.5">
        <LayerTypeIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <p className="min-w-0 flex-1 truncate text-sm font-medium leading-tight text-foreground">{element.name}</p>
      </div>
    </Card>
  );
};
