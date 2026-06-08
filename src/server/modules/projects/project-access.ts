import { and, eq, isNull } from "drizzle-orm";

import { verifyGuestToken } from "@/server/auth/guest-token";
import { projects } from "@/server/db/schema";
import { ForbiddenError, NotFoundError } from "@/server/http/errors";

import { loadProject } from "./project-repository";
import { sortElements } from "./project-serializers";

import type { ProjectWithElements } from "./types";

export async function getOwnedProject(projectId: string, userId: string): Promise<ProjectWithElements> {
  const project = await loadProject(and(eq(projects.id, projectId), eq(projects.ownerId, userId))!);

  if (!project) {
    throw new NotFoundError("Project not found");
  }

  project.elements = sortElements(project.elements);

  return project;
}

export async function assertGuestProject(projectId: string, guestToken: string): Promise<ProjectWithElements> {
  const project = await loadProject(and(eq(projects.id, projectId), isNull(projects.ownerId))!);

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
