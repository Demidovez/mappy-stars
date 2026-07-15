import { Skeleton } from "@/shared/ui";

export const EditorLayerTabsSkeleton = () => {
  return (
    <div className="px-3 pt-3 pb-0">
      <div aria-hidden className="grid h-9 w-full grid-cols-2 gap-[3px] rounded-2xl bg-muted p-[3px]">
        <Skeleton className="h-full min-h-0 w-full rounded-xl bg-background" />
        <Skeleton className="h-full min-h-0 w-full rounded-xl bg-background" />
      </div>
    </div>
  );
};
