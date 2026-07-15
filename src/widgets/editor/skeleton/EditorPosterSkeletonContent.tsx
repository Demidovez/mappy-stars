import { cn } from "@/shared/lib/utils";
import { Skeleton } from "@/shared/ui";

import { EDITOR_POSTER_SKELETON_BG_CLASS } from "../canvas-stage/utils/constants";

export const EditorPosterSkeletonContent = ({ className }: { className?: string }) => {
  return (
    <div aria-hidden className={cn("relative box-border shrink-0", EDITOR_POSTER_SKELETON_BG_CLASS, className)}>
      <div className="pointer-events-none absolute inset-[50px] border-4 border-muted" />
      <div className="box-border flex h-full min-h-0 flex-col items-center p-[50px]">
        <Skeleton className="mt-[10%] aspect-square w-[92%] max-w-full shrink-0 rounded-full" />
        <div className="flex w-full flex-1 flex-col items-center justify-end gap-4 pb-2">
          <Skeleton className="h-4 w-[68%] rounded-sm" />
          <Skeleton className="h-3.5 w-[55%] rounded-sm" />
          <div className="mt-2 flex flex-col items-center gap-2">
            <Skeleton className="h-3 w-[38%] rounded-sm" />
            <Skeleton className="h-3 w-[36%] rounded-sm" />
          </div>
        </div>
      </div>
    </div>
  );
};
