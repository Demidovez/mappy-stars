import { ProjectsListSkeleton } from "@/widgets/page-projects/ProjectsListSkeleton";

/** Route-level Suspense fallback shown while the projects segment loads (M5). */
export default function ProjectsLoading() {
  return <ProjectsListSkeleton />;
}
