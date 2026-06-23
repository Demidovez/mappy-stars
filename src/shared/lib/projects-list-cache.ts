import type { ProjectSummary } from "@/shared/api";

type ProjectsListCacheEntry = {
  projects: ProjectSummary[];
  userId: string;
};

let projectsListCache: null | ProjectsListCacheEntry = null;

export function readCachedProjectsList(userId: string): null | ProjectSummary[] {
  if (projectsListCache?.userId !== userId) {
    return null;
  }

  return projectsListCache.projects;
}

export function writeCachedProjectsList(userId: string, projects: ProjectSummary[]): void {
  projectsListCache = { projects, userId };
}

export function resetProjectsListCacheForTests(): void {
  projectsListCache = null;
}
