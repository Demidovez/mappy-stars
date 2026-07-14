import { type EditorElement, type EditorProject, type ProjectSummary } from "@/shared/api";
import { normalizeStarMapConfig } from "@/shared/api/utils";
import { resolveProjectLastSavedAt } from "@/shared/lib/project-last-saved-at";

export type ProjectsListSortOption = "created-desc" | "name-asc" | "name-desc" | "updated-asc" | "updated-desc";

export const DEFAULT_PROJECTS_LIST_SORT: ProjectsListSortOption = "updated-desc";

function readStarMapSummaryFromElements(elements: EditorElement[]) {
  const starMap = elements.find((element) => element.type === "star-map");

  if (!starMap) {
    return {
      starMapDate: null,
      starMapLat: null,
      starMapLon: null,
    };
  }

  const config = normalizeStarMapConfig(starMap.config);

  return {
    starMapDate: config.date,
    starMapLat: config.lat,
    starMapLon: config.lon,
  };
}

export function projectSummaryFromEditorState(editor: EditorProject): ProjectSummary {
  const timestamp = editor.updatedAt ?? editor.createdAt ?? new Date().toISOString();

  return {
    id: editor.id,
    name: editor.name,
    width: editor.config.width,
    height: editor.config.height,
    backgroundColor: editor.config.background.color,
    elementCount: editor.config.elements.length,
    createdAt: editor.createdAt ?? timestamp,
    updatedAt: editor.updatedAt ?? timestamp,
    lastSavedAt: null,
    thumbContentSignature: null,
    ...readStarMapSummaryFromElements(editor.config.elements),
  };
}

export function projectSummaryFromEditorDuplicate(duplicated: EditorProject, source: ProjectSummary): ProjectSummary {
  const timestamp = duplicated.updatedAt ?? duplicated.createdAt ?? new Date().toISOString();

  return {
    id: duplicated.id,
    name: duplicated.name,
    width: duplicated.config.width,
    height: duplicated.config.height,
    backgroundColor: duplicated.config.background.color,
    elementCount: duplicated.config.elements.length,
    createdAt: duplicated.createdAt ?? timestamp,
    updatedAt: duplicated.updatedAt ?? timestamp,
    lastSavedAt: null,
    thumbContentSignature: null,
    starMapDate: source.starMapDate,
    starMapLat: source.starMapLat,
    starMapLon: source.starMapLon,
  };
}

export function upsertProjectSummaryInList(projects: ProjectSummary[], summary: ProjectSummary): ProjectSummary[] {
  const existingIndex = projects.findIndex((project) => project.id === summary.id);

  if (existingIndex === -1) {
    return [summary, ...projects];
  }

  const next = [...projects];

  next[existingIndex] = { ...next[existingIndex], ...summary };

  return next;
}

export function filterProjectsByQuery(projects: ProjectSummary[], query: string): ProjectSummary[] {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return projects;
  }

  return projects.filter((project) => {
    return project.name.toLowerCase().includes(normalizedQuery);
  });
}

function compareByName(left: ProjectSummary, right: ProjectSummary): number {
  return left.name.localeCompare(right.name, undefined, { sensitivity: "base" });
}

function compareByLastSavedAt(left: ProjectSummary, right: ProjectSummary): number {
  return new Date(resolveProjectLastSavedAt(left)).getTime() - new Date(resolveProjectLastSavedAt(right)).getTime();
}

function compareByCreatedAt(left: ProjectSummary, right: ProjectSummary): number {
  return new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime();
}

export function sortProjects(projects: ProjectSummary[], sort: ProjectsListSortOption): ProjectSummary[] {
  const sorted = [...projects];

  switch (sort) {
    case "updated-asc":
      sorted.sort(compareByLastSavedAt);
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
      sorted.sort((left, right) => compareByLastSavedAt(right, left));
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

export function shouldShowProjectsBackToEditor(params: {
  backToEditorProjectId: null | string;
  isGuestMode: boolean;
  isLoadingProjects: boolean;
  projects: ProjectSummary[];
  guestProjectId?: null | string;
}): boolean {
  if (params.backToEditorProjectId === null) {
    return false;
  }

  if (params.isGuestMode) {
    return params.backToEditorProjectId === params.guestProjectId;
  }

  return params.isLoadingProjects || params.projects.some((project) => project.id === params.backToEditorProjectId);
}
