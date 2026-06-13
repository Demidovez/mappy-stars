import { verifyGuestToken } from "@/server/auth/guest-token";
import { ForbiddenError, NotFoundError } from "@/server/http/errors";

import { loadGuestProject, loadOwnedProject } from "./project-repository";
import { sortElements } from "./project-serializers";

import type { ProjectWithElements } from "./types";

export async function getOwnedProject(projectId: string, userId: string): Promise<ProjectWithElements> {
  const project = await loadOwnedProject(projectId, userId);

  if (!project) {
    throw new NotFoundError("Project not found");
  }

  project.elements = sortElements(project.elements);

  return project;
}

export async function assertGuestProject(projectId: string, guestToken: string): Promise<ProjectWithElements> {
  const project = await loadGuestProject(projectId);

  if (!project) {
    throw new NotFoundError("Project not found");
  }

  if (
    !project.guestTokenExpiresAt ||
    project.guestTokenExpiresAt < new Date() ||
    !project.guestTokenHash ||
    !verifyGuestToken(guestToken, project.guestTokenHash)
  ) {
    throw new ForbiddenError("Invalid or expired guest session");
  }

  project.elements = sortElements(project.elements);

  return project;
}
