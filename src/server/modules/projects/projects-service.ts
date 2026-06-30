import { randomBytes } from "node:crypto";

import { hashGuestToken, verifyGuestToken } from "@/server/auth/guest-token";
import { getEnv } from "@/server/config/env";
import * as projectsRepo from "@/server/db/repositories/projects";
import * as userImagesRepo from "@/server/db/repositories/user-images";
import { BadRequestError, ForbiddenError, NotFoundError, ServiceUnavailableError } from "@/server/http/errors";
import { createDefaultProjectConfig, mergeProjectConfig } from "@/server/modules/editor/project-config";
import * as usersService from "@/server/modules/users/users-service";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { assertGuestProject, getOwnedProject } from "./project-access";
import { toEditorState, toProjectSummary } from "./project-serializers";
import { canOwnMoreProjects, FREE_MAX_PROJECTS } from "./projects-limits";

import type { CreateProjectInput, UpdateProjectInput } from "./schemas";
import type { ProjectRow } from "./types";
import type { UpdateEditorStateInput } from "@/server/modules/editor/schemas";

export { getOwnedProject } from "./project-access";
export { getStarMapSkeletonSvgWithOverrides, getStarMapSvg, getStarMapSvgWithOverrides } from "./star-map-service";

const GUEST_PROJECT_TOKEN_TTL_DAYS = 30;

function isForceSaveFailure(): boolean {
  const v = getEnv("FORCE_EDITOR_SAVE_FAILURE");

  return v === "true" || v === "1";
}

async function assertOwnedUserImage(userId: null | string, imageId: null | string): Promise<void> {
  if (!imageId) {
    return;
  }

  if (!userId) {
    throw new BadRequestError(API_ERROR.INVALID_POSTER_BACKGROUND);
  }

  const image = await userImagesRepo.findByIdForUser(userId, imageId);

  if (!image) {
    throw new BadRequestError(API_ERROR.INVALID_POSTER_BACKGROUND);
  }
}

export async function listForUser(userId: string) {
  const rows = await projectsRepo.listByOwner(userId);

  return rows.map((project) => toProjectSummary(project));
}

export async function createForUser(userId: string, dto: CreateProjectInput) {
  const user = await usersService.findById(userId);

  if (!user) {
    throw new BadRequestError(API_ERROR.USER_NOT_FOUND);
  }

  const projectCount = await projectsRepo.countByOwner(userId);

  if (!canOwnMoreProjects(user.subscriptionTier, projectCount)) {
    throw new BadRequestError(API_ERROR.PROJECT_QUOTA_EXCEEDED, {
      params: { maxCount: FREE_MAX_PROJECTS },
    });
  }

  const created = await projectsRepo.insert({
    ownerId: userId,
    name: dto.name?.trim() || "Untitled poster",
    config: createDefaultProjectConfig(),
    guestTokenHash: null,
    guestTokenExpiresAt: null,
  });

  return toEditorState(await getOwnedProject(created.id, userId));
}

export async function createGuestProject(dto: CreateProjectInput) {
  const plainToken = randomBytes(32).toString("base64url");
  const tokenHash = hashGuestToken(plainToken);
  const expiresAt = new Date();

  expiresAt.setDate(expiresAt.getDate() + GUEST_PROJECT_TOKEN_TTL_DAYS);

  const created = await projectsRepo.insert({
    ownerId: null,
    guestTokenHash: tokenHash,
    guestTokenExpiresAt: expiresAt,
    name: dto.name?.trim() || "Untitled poster",
    config: createDefaultProjectConfig(),
  });

  const loaded = await projectsRepo.findById(created.id);

  return { ...toEditorState(loaded!), guestToken: plainToken };
}

export async function getGuestEditorState(projectId: string, guestToken: string) {
  const project = await assertGuestProject(projectId, guestToken);

  return toEditorState(project);
}

export async function updateGuestEditorState(projectId: string, guestToken: string, dto: UpdateEditorStateInput) {
  if (isForceSaveFailure()) {
    throw new ServiceUnavailableError(API_ERROR.SERVICE_UNAVAILABLE, {
      detail: "Test: forced editor save failure (unset FORCE_EDITOR_SAVE_FAILURE)",
    });
  }

  const project = await assertGuestProject(projectId, guestToken);

  return updateEditorStateOnEntity(project, dto);
}

export async function claimGuestProject(projectId: string, guestToken: string, userId: string) {
  const project = await projectsRepo.findGuestProject(projectId);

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

  const user = await usersService.findById(userId);

  if (!user) {
    throw new BadRequestError(API_ERROR.USER_NOT_FOUND);
  }

  const projectCount = await projectsRepo.countByOwner(userId);

  if (!canOwnMoreProjects(user.subscriptionTier, projectCount)) {
    throw new BadRequestError(API_ERROR.PROJECT_QUOTA_EXCEEDED, {
      params: { maxCount: FREE_MAX_PROJECTS },
    });
  }

  await projectsRepo.update(projectId, {
    ownerId: userId,
    guestTokenHash: null,
    guestTokenExpiresAt: null,
  });

  return toEditorState(await getOwnedProject(projectId, userId));
}

async function updateEditorStateOnEntity(project: ProjectRow, dto: UpdateEditorStateInput) {
  const merged = dto.config ? mergeProjectConfig(project.config, dto.config) : project.config;
  const nextImageId = merged.background.imageId;

  await assertOwnedUserImage(project.ownerId, nextImageId);

  const name = dto.name?.trim() || project.name;

  await projectsRepo.update(project.id, {
    name,
    config: merged,
  });

  const reloaded = await projectsRepo.findById(project.id);

  return toEditorState(reloaded!);
}

export async function getProjectSummary(projectId: string, userId: string) {
  return toProjectSummary(await getOwnedProject(projectId, userId));
}

export async function getEditorState(projectId: string, userId: string) {
  return toEditorState(await getOwnedProject(projectId, userId));
}

export async function updateProjectMetadata(projectId: string, userId: string, dto: UpdateProjectInput) {
  const project = await getOwnedProject(projectId, userId);
  const merged = dto.config ? mergeProjectConfig(project.config, dto.config) : project.config;

  await assertOwnedUserImage(userId, merged.background.imageId);

  const name = dto.name?.trim() || project.name;

  await projectsRepo.update(projectId, {
    name,
    config: merged,
  });

  return toProjectSummary(await getOwnedProject(projectId, userId));
}

export async function updateEditorState(projectId: string, userId: string, dto: UpdateEditorStateInput) {
  if (isForceSaveFailure()) {
    throw new ServiceUnavailableError(API_ERROR.SERVICE_UNAVAILABLE, {
      detail: "Test: forced editor save failure (unset FORCE_EDITOR_SAVE_FAILURE)",
    });
  }

  const project = await getOwnedProject(projectId, userId);

  return updateEditorStateOnEntity(project, dto);
}

export async function removeProject(projectId: string, userId: string): Promise<void> {
  await getOwnedProject(projectId, userId);
  await projectsRepo.remove(projectId);
}
