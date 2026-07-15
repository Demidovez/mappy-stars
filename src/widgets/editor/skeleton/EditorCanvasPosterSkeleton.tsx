import { cn } from "@/shared/lib/utils";

import { EDITOR_WORKSPACE_BG_CLASS, VIEWPORT_PADDING } from "../canvas-stage/utils/constants";

import { EditorPosterSkeletonContent } from "./EditorPosterSkeletonContent";

export const EditorCanvasPosterSkeleton = ({ className }: { className?: string }) => {
  return (
    <div
      className={cn(
        "box-border flex h-full min-h-0 w-full items-center justify-center",
        EDITOR_WORKSPACE_BG_CLASS,
        className,
      )}
      style={{ padding: VIEWPORT_PADDING / 2 }}
    >
      <EditorPosterSkeletonContent className="aspect-2480/3508 h-full max-h-full w-auto max-w-full" />
    </div>
  );
};
