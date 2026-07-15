import { Skeleton } from "@/shared/ui";

export const EditorInspectorFooterSkeleton = () => {
  return (
    <div aria-hidden className="flex w-full flex-col gap-2">
      <div className="flex h-8 w-full items-center">
        <div className="flex h-8 items-center gap-1.5 rounded-full px-3">
          <Skeleton className="size-4 shrink-0 rounded-full" />
          <Skeleton className="h-4 w-12 rounded-md" />
        </div>
      </div>

      <div className="flex h-8 w-full items-center justify-between gap-2">
        <Skeleton className="h-8 w-18 shrink-0 rounded-full" />
        <Skeleton className="h-8 w-26 shrink-0 rounded-full" />
      </div>
    </div>
  );
};
