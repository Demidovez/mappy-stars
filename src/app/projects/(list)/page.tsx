"use client";

import { useRequireAuth } from "@/shared/hooks/useRequireAuth";
import { useCurrentGuestProjectAccess } from "@/shared/lib/guest-project-access.hooks";
import { ProjectsListContent } from "@/widgets/page-projects/ProjectsListContent";
import { ProjectsListSkeleton } from "@/widgets/page-projects/ProjectsListSkeleton";

export default function ProjectsListPage() {
  const guestAccess = useCurrentGuestProjectAccess();

  const { isAuthorized, isChecking } = useRequireAuth({
    projectId: guestAccess?.projectId,
  });

  if (isChecking) {
    return <ProjectsListSkeleton />;
  }

  if (!isAuthorized) {
    return null;
  }

  return <ProjectsListContent />;
}
