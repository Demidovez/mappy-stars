import { cn } from "@/shared/lib/utils";
import { Card, Skeleton } from "@/shared/ui";

import { EDITOR_MOBILE_CANVAS_BOTTOM_PAD_CLASS } from "../layout/editor-mobile-chrome";
import { EDITOR_PANEL_CARD_CLASS } from "../panel-card-styles";

import { EditorCanvasPosterSkeleton } from "./EditorCanvasPosterSkeleton";
import { EditorHeaderSkeleton } from "./EditorHeaderSkeleton";

export const EditorMobileSkeleton = () => {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <Card
        className={cn(
          "pointer-events-auto z-20 shrink-0 rounded-none border-x-0 border-t-0 shadow-none",
          EDITOR_PANEL_CARD_CLASS,
        )}
        size="sm"
      >
        <div className="flex min-w-0 items-center gap-1 pr-2">
          <div className="min-w-0 flex-1">
            <EditorHeaderSkeleton />
          </div>
          <Skeleton aria-hidden className="size-7 shrink-0 rounded-full" />
          <Skeleton aria-hidden className="h-8 w-8 shrink-0 rounded-md" />
        </div>
      </Card>

      <div className={`relative min-h-0 min-w-0 flex-1 ${EDITOR_MOBILE_CANVAS_BOTTOM_PAD_CLASS}`}>
        <EditorCanvasPosterSkeleton />
      </div>

      <nav
        aria-hidden
        className="editor-mobile-bottom-nav pointer-events-none absolute inset-x-0 bottom-0 z-50 flex shrink-0 items-stretch gap-0.5 border-t border-border bg-background/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-sm"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <div
            className="flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 py-1.5"
            key={index}
          >
            <Skeleton className="size-5 rounded-md" />
            <Skeleton className="h-2 w-10 rounded-md" />
          </div>
        ))}
      </nav>
    </div>
  );
};
