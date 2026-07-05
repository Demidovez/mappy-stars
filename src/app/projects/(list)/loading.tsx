import { ProjectsListSkeleton } from "@/widgets/page-projects/ProjectsListSkeleton";

/** Suspense fallback for the projects list route only (not nested editor routes). */
export default function ProjectsListLoading() {
  return <ProjectsListSkeleton />;
}
