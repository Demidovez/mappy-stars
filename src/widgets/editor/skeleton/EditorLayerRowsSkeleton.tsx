import { Skeleton } from "@/shared/ui";

import { LAYER_ROW_HEIGHT_PX } from "../element-tree/layer-row-metrics";

import { LAYER_ROW_COUNT } from "./editor-skeleton-constants";

export const EditorLayerRowsSkeleton = () => {
  return (
    <div className="flex flex-col gap-1 px-3 pt-1 pb-3">
      {Array.from({ length: LAYER_ROW_COUNT }, (_, index) => (
        <div
          aria-hidden
          className="flex items-center gap-2 rounded-lg px-2"
          key={index}
          style={{ height: LAYER_ROW_HEIGHT_PX }}
        >
          <Skeleton className="size-4 shrink-0 rounded-sm" />
          <Skeleton className="h-3.5 min-w-0 flex-1 rounded-md" />
          <Skeleton className="size-6 shrink-0 rounded-md" />
        </div>
      ))}
    </div>
  );
};
