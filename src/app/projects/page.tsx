"use client";

import { useRequireAuth } from "@/shared/hooks/useRequireAuth";
import { ProjectsListContent } from "@/widgets/page-projects/ProjectsListContent";

export default function ProjectsListPage() {
  const { isAuthorized, isChecking } = useRequireAuth();

  if (isChecking || !isAuthorized) {
    return null;
  }

  return <ProjectsListContent />;
}
