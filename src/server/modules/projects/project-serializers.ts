import { normalizeStarMapConfig } from "@/shared/api/utils";

import type { ProjectWithElements } from "./types";
import type { ProjectElementRow } from "@/server/db/types";
import type { NormalizedCanvasSettings } from "@/server/modules/editor/editor-service";

export function sortElements<T extends { layerOrder: number }>(elements: T[]): T[] {
  return [...elements].sort((a, b) => a.layerOrder - b.layerOrder);
}

export function canvasColumns(canvas: NormalizedCanvasSettings) {
  return {
    posterWidth: canvas.posterWidth,
    posterHeight: canvas.posterHeight,
    backgroundColor: canvas.backgroundColor,
    posterBackgroundUserImageId: canvas.posterBackgroundUserImageId,
    posterBackgroundObjectFit: canvas.posterBackgroundObjectFit,
    posterBackgroundObjectPosition: canvas.posterBackgroundObjectPosition,
    posterBackgroundImageVisible: canvas.posterBackgroundImageVisible,
  };
}

export function readStarMapSummaryFromElements(elements: ProjectElementRow[]) {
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

export function toProjectSummary(project: ProjectWithElements) {
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    posterWidth: project.posterWidth,
    posterHeight: project.posterHeight,
    backgroundColor: project.backgroundColor,
    elementCount: project.elements.length,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    ...readStarMapSummaryFromElements(project.elements),
  };
}

export function toEditorState(project: ProjectWithElements) {
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    posterWidth: project.posterWidth,
    posterHeight: project.posterHeight,
    backgroundColor: project.backgroundColor,
    posterBackgroundUserImageId: project.posterBackgroundUserImageId,
    posterBackgroundObjectFit: project.posterBackgroundObjectFit,
    posterBackgroundObjectPosition: project.posterBackgroundObjectPosition,
    posterBackgroundImageVisible: project.posterBackgroundImageVisible !== false,
    elements: sortElements(project.elements).map((element) => ({
      id: element.id,
      type: element.type,
      name: element.name,
      layerOrder: element.layerOrder,
      x: element.x,
      y: element.y,
      width: element.width,
      height: element.height,
      rotation: element.rotation,
      locked: element.locked,
      visible: element.visible !== false,
      projectId: project.id,
      config: element.config,
    })),
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}
