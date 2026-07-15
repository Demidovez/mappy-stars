import { cn } from "@/shared/lib/utils";
import { Skeleton } from "@/shared/ui";

import {
  PROJECT_CARD_ARTICLE_CLASS,
  PROJECT_CARD_LAST_SAVED_LINE_CLASS,
  PROJECT_CARD_STAR_MAP_LINE_CLASS,
} from "./project-card-layout";
import { PROJECT_CARD_DEFAULT_PREVIEW_ASPECT_RATIO } from "./project-card-preview-frame";
import { ProjectCardContentLayout } from "./ProjectCardContentLayout";
import { ProjectCardPreviewSkeleton } from "./ProjectCardPreviewSkeleton";

type ProjectCardSkeletonProps = {
  className?: string;
};

export const ProjectCardSkeleton = ({ className }: ProjectCardSkeletonProps) => {
  return (
    <article className={cn(PROJECT_CARD_ARTICLE_CLASS, className)}>
      <div className="absolute top-[10px] right-[10px] z-20">
        <Skeleton aria-hidden className="size-10 rounded-lg" />
      </div>

      <ProjectCardContentLayout
        metadata={
          <>
            <Skeleton aria-hidden className={cn(PROJECT_CARD_STAR_MAP_LINE_CLASS, "h-5 w-2/3 rounded-md")} />
            <Skeleton aria-hidden className={cn(PROJECT_CARD_LAST_SAVED_LINE_CLASS, "h-4 w-1/2 rounded-md")} />
          </>
        }
        preview={<ProjectCardPreviewSkeleton aspectRatio={PROJECT_CARD_DEFAULT_PREVIEW_ASPECT_RATIO} />}
        title={<Skeleton aria-hidden className="block h-5.5 w-3/4 rounded-md" />}
      />
    </article>
  );
};
