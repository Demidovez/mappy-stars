import { type ProjectSummary } from "@/shared/api";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { type ProjectsListSortOption } from "@/shared/lib/projects-list-view";

export const EMPTY_PROJECTS: ProjectSummary[] = [];

export const PROJECTS_LIST_SORT_OPTIONS: Array<{ label: string; value: ProjectsListSortOption }> = [
  { value: "updated-desc", label: "Last saved (newest)" },
  { value: "updated-asc", label: "Last saved (oldest)" },
  { value: "name-asc", label: "Name (A–Z)" },
  { value: "name-desc", label: "Name (Z–A)" },
  { value: "created-desc", label: "Date created (newest)" },
];

export function resolveIsLoadingProjects(params: {
  guestProjectQueryPending: boolean;
  isGuestMode: boolean;
  projectsLength: number;
  projectsQueryPending: boolean;
  sessionUserId: string | undefined;
}): boolean {
  if (params.sessionUserId) {
    return params.projectsQueryPending && params.projectsLength === 0;
  }

  if (params.isGuestMode) {
    return params.guestProjectQueryPending && params.projectsLength === 0;
  }

  return false;
}

export function resolveProjectsLoadError(params: {
  guestProjectQueryError: boolean;
  guestProjectQueryErrorValue: unknown;
  isGuestMode: boolean;
  projectsLength: number;
  projectsQueryError: boolean;
  projectsQueryErrorValue: unknown;
  sessionUserId: string | undefined;
}): null | string {
  if (params.projectsLength > 0) {
    return null;
  }

  if (params.sessionUserId) {
    if (!params.projectsQueryError) {
      return null;
    }

    return resolveApiErrorMessage(params.projectsQueryErrorValue, "Could not load your projects");
  }

  if (!params.isGuestMode || !params.guestProjectQueryError) {
    return null;
  }

  return resolveApiErrorMessage(params.guestProjectQueryErrorValue, "Could not load your project");
}
