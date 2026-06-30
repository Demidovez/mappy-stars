import * as projectsRepo from "@/server/db/repositories/projects";

import type { ProjectRow } from "@/server/db/types";

export async function loadProjectById(projectId: string): Promise<null | ProjectRow> {
  return projectsRepo.findById(projectId);
}

export async function loadOwnedProject(projectId: string, userId: string): Promise<null | ProjectRow> {
  return projectsRepo.findByIdAndOwner(projectId, userId);
}

export async function loadGuestProject(projectId: string): Promise<null | ProjectRow> {
  return projectsRepo.findGuestProject(projectId);
}
