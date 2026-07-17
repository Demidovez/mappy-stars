import { Skeleton } from "@/shared/ui";

export const ProjectsListToolbarSkeleton = () => {
  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-card px-4 py-2">
        <div className="projects-list-toolbar__layout">
          <Skeleton aria-hidden className="projects-list-toolbar__search h-9 rounded-xl" />
          <Skeleton aria-hidden className="projects-list-toolbar__sort h-5.5 w-28 rounded-md" />
        </div>
      </div>
    </div>
  );
};
