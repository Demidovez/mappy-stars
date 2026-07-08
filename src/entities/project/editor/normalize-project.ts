import { type EditorProject } from "../types";

import { coerceDividerElement, coerceImageElement, syncCanvasFrameLayout } from "./defaults";

export function normalizeProjectForState(project: EditorProject): EditorProject {
  const { width, height, background } = project.config;
  const synced = syncCanvasFrameLayout(width, height, project.config.elements);

  return {
    ...project,
    config: {
      ...project.config,
      version: 1,
      background: {
        ...background,
        imageVisible: background.imageVisible !== false,
      },
      elements: synced.map((element) => {
        const next = {
          ...element,
          projectId: project.id,
          visible: element.visible !== false,
        };

        if (next.type === "divider") {
          return coerceDividerElement(next);
        }

        if (next.type === "image") {
          return coerceImageElement(next);
        }

        return next;
      }),
    },
  };
}

export function filterSelectedIdsToProjectElements(project: EditorProject, selectedElementIds: string[]): string[] {
  const idSet = new Set(project.config.elements.map((e) => e.id));

  return selectedElementIds.filter((id) => idSet.has(id));
}
