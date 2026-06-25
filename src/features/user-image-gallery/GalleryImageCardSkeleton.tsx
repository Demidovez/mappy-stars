import { Skeleton } from "@/shared/ui";

export const GalleryImageCardSkeleton = () => {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <Skeleton aria-hidden className="aspect-square w-full rounded-lg" />
      <div className="flex min-w-0 items-center gap-0.5">
        <Skeleton aria-hidden className="h-4 flex-1 rounded-md" />
        <Skeleton aria-hidden className="size-6 shrink-0 rounded-md" />
      </div>
    </div>
  );
};
