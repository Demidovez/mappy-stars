import { Skeleton } from "@/shared/ui";

export const GalleryToolbarSkeleton = () => {
  return (
    <div className="space-y-3">
      <div className="projects-list-toolbar__layout">
        <Skeleton aria-hidden className="projects-list-toolbar__search h-11 rounded-xl" />
        <div className="projects-list-toolbar__sort">
          <Skeleton aria-hidden className="h-9 w-28 rounded-lg" />
        </div>
      </div>
    </div>
  );
};
