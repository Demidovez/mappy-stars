import * as projectsRepo from "@/server/db/repositories/projects";

import type { ProjectWithElements } from "./types";
import type { NormalizedElement } from "@/server/modules/editor/types";

export async function loadProjectById(projectId: string): Promise<null | ProjectWithElements> {
  return projectsRepo.findById(projectId);
}

export async function loadOwnedProject(projectId: string, userId: string): Promise<null | ProjectWithElements> {
  return projectsRepo.findByIdAndOwner(projectId, userId);
}

export async function loadGuestProject(projectId: string): Promise<null | ProjectWithElements> {
  return projectsRepo.findGuestProject(projectId);
}

export async function insertElements(projectId: string, elements: NormalizedElement[]): Promise<void> {
  if (elements.length === 0) {
    return;
  }

  await projectsRepo.replaceElements(
    projectId,
    elements.map((element) => ({
      id: element.id,
      projectId,
      type: element.type,
      name: element.name,
      layerOrder: element.layerOrder,
      x: element.x,
      y: element.y,
      width: element.width,
      height: element.height,
      rotation: element.rotation,
      locked: element.locked,
      visible: element.visible,
      config: element.config,
    })),
  );
}
