"use client";

import { useRequireAuth } from "@/shared/hooks/useRequireAuth";
import { ProjectsListContent } from "@/widgets/page-projects/ProjectsListContent";
import { ProjectsListSkeleton } from "@/widgets/page-projects/ProjectsListSkeleton";

export default function ProjectsListPage() {
  const { isAuthorized, isChecking } = useRequireAuth();

  if (isChecking) {
    return <ProjectsListSkeleton />;
  }

  if (!isAuthorized) {
    return null;
  }

  return <ProjectsListContent />;
}
