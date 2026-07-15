import { cn } from "@/shared/lib/utils";
import { Skeleton } from "@/shared/ui";

export const EditorHeaderSkeleton = ({ className }: { className?: string }) => {
  return (
    <div className={cn("flex min-w-0 items-center gap-1.5 py-1.5 pl-1.5 pr-3", className)}>
      <Skeleton aria-hidden className="size-7 shrink-0 rounded-full" />
      <Skeleton aria-hidden className="h-5 min-w-0 flex-1 rounded-md" />
      <Skeleton aria-hidden className="size-7 shrink-0 rounded-full" />
    </div>
  );
};
