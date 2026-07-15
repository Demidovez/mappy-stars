import { cn } from "@/shared/lib/utils";
import { Card, Skeleton } from "@/shared/ui";

import { EDITOR_PANEL_CARD_CLASS } from "../panel-card-styles";

import { EditorCanvasPosterSkeleton } from "./EditorCanvasPosterSkeleton";
import { EditorHeaderSkeleton } from "./EditorHeaderSkeleton";
import { EditorInspectorFooterSkeleton } from "./EditorInspectorFooterSkeleton";
import { EditorInspectorSectionsSkeleton } from "./EditorInspectorSectionsSkeleton";
import { EditorLayerRowsSkeleton } from "./EditorLayerRowsSkeleton";
import { EditorLayerTabsSkeleton } from "./EditorLayerTabsSkeleton";

export const EditorDesktopSkeleton = () => {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="absolute inset-0 z-0 min-h-0 min-w-0">
        <EditorCanvasPosterSkeleton />
      </div>

      <div className="pointer-events-none absolute inset-y-0 left-0 z-20 flex h-full w-[300px] min-h-0 shrink-0 flex-col py-3 pr-3 pl-4">
        <div className="pointer-events-auto flex h-full min-h-0 flex-col gap-4">
          <Card className={cn("shrink-0", EDITOR_PANEL_CARD_CLASS)} size="sm">
            <EditorHeaderSkeleton />
          </Card>

          <div className="flex max-h-[50%] min-h-0 shrink-0 flex-col">
            <Card className={cn("flex w-full flex-col", EDITOR_PANEL_CARD_CLASS)} size="sm">
              <EditorLayerTabsSkeleton />
              <EditorLayerRowsSkeleton />
            </Card>
          </div>

          <Card className={cn("mt-auto shrink-0", EDITOR_PANEL_CARD_CLASS)} size="sm">
            <div className="px-4 py-3">
              <EditorInspectorFooterSkeleton />
            </div>
          </Card>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-y-0 right-0 z-20 flex h-full w-[320px] min-h-0 shrink-0 flex-col gap-4 pt-3 pr-4 pl-3">
        <Card className={cn("pointer-events-auto shrink-0", EDITOR_PANEL_CARD_CLASS)} size="sm">
          <div className="px-4 py-3">
            <Skeleton aria-hidden className="h-8 w-full rounded-full" />
          </div>
        </Card>

        <div className="pointer-events-auto flex min-h-0 flex-1 flex-col gap-4 overflow-hidden pb-4">
          <EditorInspectorSectionsSkeleton />
        </div>
      </div>
    </div>
  );
};
