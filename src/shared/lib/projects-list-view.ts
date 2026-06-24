import { type EditorProject, type ProjectSummary } from "@/shared/api";

export type ProjectsListSortOption = "created-desc" | "name-asc" | "name-desc" | "updated-asc" | "updated-desc";

export const DEFAULT_PROJECTS_LIST_SORT: ProjectsListSortOption = "updated-desc";

export function projectSummaryFromEditorDuplicate(duplicated: EditorProject, source: ProjectSummary): ProjectSummary {
  const timestamp = duplicated.updatedAt ?? duplicated.createdAt ?? new Date().toISOString();

  return {
    id: duplicated.id,
    name: duplicated.name,
    description: duplicated.description,
    posterWidth: duplicated.posterWidth,
    posterHeight: duplicated.posterHeight,
    backgroundColor: duplicated.backgroundColor,
    elementCount: duplicated.elements.length,
    createdAt: duplicated.createdAt ?? timestamp,
    updatedAt: duplicated.updatedAt ?? timestamp,
    starMapDate: source.starMapDate,
    starMapLat: source.starMapLat,
    starMapLon: source.starMapLon,
  };
}

export function filterProjectsByQuery(projects: ProjectSummary[], query: string): ProjectSummary[] {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return projects;
  }

  return projects.filter((project) => {
    const haystack = [project.name, project.description ?? ""].join(" ").toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

function compareByName(left: ProjectSummary, right: ProjectSummary): number {
  return left.name.localeCompare(right.name, undefined, { sensitivity: "base" });
}

function compareByUpdatedAt(left: ProjectSummary, right: ProjectSummary): number {
  return new Date(left.updatedAt).getTime() - new Date(right.updatedAt).getTime();
}

function compareByCreatedAt(left: ProjectSummary, right: ProjectSummary): number {
  return new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime();
}

export function sortProjects(projects: ProjectSummary[], sort: ProjectsListSortOption): ProjectSummary[] {
  const sorted = [...projects];

  switch (sort) {
    case "updated-asc":
      sorted.sort(compareByUpdatedAt);
      break;
    case "name-asc":
      sorted.sort(compareByName);
      break;
    case "name-desc":
      sorted.sort((left, right) => compareByName(right, left));
      break;
    case "created-desc":
      sorted.sort((left, right) => compareByCreatedAt(right, left));
      break;
    case "updated-desc":
    default:
      sorted.sort((left, right) => compareByUpdatedAt(right, left));
      break;
  }

  return sorted;
}

export function prepareProjectsList(
  projects: ProjectSummary[],
  query: string,
  sort: ProjectsListSortOption,
): ProjectSummary[] {
  return sortProjects(filterProjectsByQuery(projects, query), sort);
}
