import { useLocale } from "@/shared/lib/i18n";

import { ProjectCardSkeleton } from "./ProjectCardSkeleton";
import { ProjectsListHeader } from "./ProjectsListHeader";
import { ProjectsListToolbarSkeleton } from "./ProjectsListToolbarSkeleton";

const DEFAULT_CARD_COUNT = 6;

type ProjectsListSkeletonProps = {
  cardCount?: number;
};

export const ProjectsListSkeleton = ({ cardCount = DEFAULT_CARD_COUNT }: ProjectsListSkeletonProps) => {
  const { t } = useLocale();

  return (
    <div className="h-full min-h-0 flex-1 overflow-y-auto scrollbar-thin">
      <div aria-busy="true" aria-label={t("loading")} className="mx-auto max-w-6xl space-y-6 p-6" role="status">
        <ProjectsListHeader createDisabled />

        <ProjectsListToolbarSkeleton />

        <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: cardCount }, (_, index) => (
            <ProjectCardSkeleton key={index} />
          ))}
        </div>
      </div>
    </div>
  );
};
