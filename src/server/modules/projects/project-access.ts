import { verifyGuestToken } from "@/server/auth/guest-token";
import { ForbiddenError, NotFoundError } from "@/server/http/errors";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { loadGuestProject, loadOwnedProject } from "./project-repository";
import { sortElements } from "./project-serializers";

import type { ProjectRow } from "./types";

export async function getOwnedProject(projectId: string, userId: string): Promise<ProjectRow> {
  const project = await loadOwnedProject(projectId, userId);

  if (!project) {
    throw new NotFoundError(API_ERROR.PROJECT_NOT_FOUND);
  }

  project.config.elements = sortElements(project.config.elements);

  return project;
}

export async function assertGuestProject(projectId: string, guestToken: string): Promise<ProjectRow> {
  const project = await loadGuestProject(projectId);

  if (!project) {
    throw new NotFoundError(API_ERROR.PROJECT_NOT_FOUND);
  }

  if (
    !project.guestTokenExpiresAt ||
    project.guestTokenExpiresAt < new Date() ||
    !project.guestTokenHash ||
    !verifyGuestToken(guestToken, project.guestTokenHash)
  ) {
    throw new ForbiddenError(API_ERROR.GUEST_SESSION_INVALID);
  }

  project.config.elements = sortElements(project.config.elements);

  return project;
}
