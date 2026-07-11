import { Skeleton } from "@/shared/ui";

import { ProjectCardPreviewFrame } from "./ProjectCardPreviewFrame";

type ProjectCardPreviewSkeletonProps = {
  aspectRatio: string;
};

export const ProjectCardPreviewSkeleton = ({ aspectRatio }: ProjectCardPreviewSkeletonProps) => {
  return (
    <ProjectCardPreviewFrame aspectRatio={aspectRatio} variant="skeleton">
      <Skeleton aria-hidden className="absolute inset-0 rounded-none" />
    </ProjectCardPreviewFrame>
  );
};
