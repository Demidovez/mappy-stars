import { computeProjectContentSignature } from "@/server/modules/export/content-signature";
import { normalizeStarMapConfig } from "@/shared/api/utils";

import { projectEditorRevision } from "./project-revision";

import type { ProjectRow } from "./types";
import type { EditorElement, EditorProject, ProjectSummary } from "@/entities/project/types";

export function sortElements<T extends { layerOrder: number }>(elements: T[]): T[] {
  return [...elements].sort((a, b) => a.layerOrder - b.layerOrder);
}

export function readStarMapSummaryFromElements(elements: EditorElement[]) {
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

export function toProjectSummary(project: ProjectRow): ProjectSummary {
  const elements = sortElements(project.config.elements);

  return {
    id: project.id,
    name: project.name,
    width: project.config.width,
    height: project.config.height,
    backgroundColor: project.config.background.color,
    elementCount: elements.length,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
    lastSavedAt: project.lastSavedAt?.toISOString() ?? null,
    // This is the cache key for the current project content, not a marker of the
    // thumbnail that has already finished rendering in the background.
    thumbContentSignature: computeProjectContentSignature(project),
    ...readStarMapSummaryFromElements(elements),
  };
}

export function toEditorState(project: ProjectRow): EditorProject {
  const elements = sortElements(project.config.elements);

  return {
    id: project.id,
    name: project.name,
    config: {
      ...project.config,
      elements: elements.map((element) => ({
        ...element,
        visible: element.visible !== false,
        projectId: project.id,
      })),
    },
    createdAt: project.createdAt.toISOString(),
    // The editor's optimistic-concurrency token: the last content save, not Appwrite's `$updatedAt`
    // (which background thumbnail writes bump). See {@link projectEditorRevision}.
    updatedAt: projectEditorRevision(project),
  };
}
