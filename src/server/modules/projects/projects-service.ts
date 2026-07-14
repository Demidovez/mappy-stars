import { randomBytes } from "node:crypto";

import * as Sentry from "@sentry/nextjs";

import { hashGuestToken, verifyGuestToken } from "@/server/auth/guest-token";
import { getEnv } from "@/server/config/env";
import * as projectsRepo from "@/server/db/repositories/projects";
import * as userImagesRepo from "@/server/db/repositories/user-images";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ServiceUnavailableError,
} from "@/server/http/errors";
import { withKeyedLock } from "@/server/lib/keyed-lock";
import {
  createBlankProjectConfig,
  createDefaultProjectConfig,
  mergeProjectConfig,
} from "@/server/modules/editor/project-config";
import { computeProjectContentSignature } from "@/server/modules/export/content-signature";
import { deleteTemplateBySourceProjectId } from "@/server/modules/project-templates/project-templates-service";
import * as usersService from "@/server/modules/users/users-service";
import { API_ERROR } from "@/shared/lib/error-codes";

import { buildEditorStatePayload } from "./editor-state-payload";
import { assertGuestProject, getOwnedProject } from "./project-access";
import { projectEditorRevision } from "./project-revision";
import { toEditorState, toProjectSummary } from "./project-serializers";
import { scheduleProjectThumbRefresh } from "./project-thumb-scheduler";
import { canOwnMoreProjects, FREE_MAX_PROJECTS } from "./projects-limits";

import type { CreateProjectInput, UpdateProjectInput } from "./schemas";
import type { ProjectRow } from "./types";
import type { UpdateEditorStateInput } from "@/server/modules/editor/schemas";

export { getOwnedProject } from "./project-access";
export {
  getGuestStarMapSkeletonSvgWithOverrides,
  getGuestStarMapSvg,
  getGuestStarMapSvgWithOverrides,
  getStarMapSkeletonSvgWithOverrides,
  getStarMapSvg,
  getStarMapSvgWithOverrides,
} from "./star-map-service";

const GUEST_PROJECT_TOKEN_TTL_DAYS = 30;

function isForceSaveFailure(): boolean {
  const v = getEnv("FORCE_EDITOR_SAVE_FAILURE");

  return v === "true" || v === "1";
}

function resolveInitialProjectConfig(dto: CreateProjectInput) {
  return dto.variant === "blank" ? createBlankProjectConfig() : createDefaultProjectConfig();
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

  // Serialize count-then-insert per user so parallel requests can't each read an
  // under-limit count and both insert (TOCTOU quota bypass).
  return withKeyedLock(`project-quota:${userId}`, async () => {
    const projectCount = await projectsRepo.countByOwner(userId);

    if (!canOwnMoreProjects(user.subscriptionTier, projectCount)) {
      throw new BadRequestError(API_ERROR.PROJECT_QUOTA_EXCEEDED, {
        params: { maxCount: FREE_MAX_PROJECTS },
      });
    }

    const created = await projectsRepo.insert({
      ownerId: userId,
      name: dto.name?.trim() || "Untitled poster",
      config: resolveInitialProjectConfig(dto),
      guestTokenHash: null,
      guestTokenExpiresAt: null,
      thumbStorageFileId: null,
      thumbContentSignature: null,
      lastSavedAt: null,
    });

    scheduleProjectThumbRefresh(created.id, computeProjectContentSignature(created));

    return toEditorState(await getOwnedProject(created.id, userId));
  });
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
    config: resolveInitialProjectConfig(dto),
    thumbStorageFileId: null,
    thumbContentSignature: null,
    lastSavedAt: null,
  });

  const loaded = await projectsRepo.findById(created.id);

  return { ...toEditorState(loaded!), guestToken: plainToken };
}

export async function getGuestEditorState(projectId: string, guestToken: string) {
  const project = await assertGuestProject(projectId, guestToken);

  return buildEditorStatePayload(project, { includeReusableFormats: false });
}

/**
 * Deletes unclaimed guest projects whose token has expired (and their storage/export
 * rows via {@link projectsRepo.remove}). Run on boot and periodically so guest rows
 * don't accumulate forever. Idempotent; per-project failures are isolated.
 */
export async function purgeExpiredGuestProjects(): Promise<number> {
  const expired = await projectsRepo.findExpiredGuestProjects(new Date());

  let removed = 0;

  for (const project of expired) {
    try {
      await projectsRepo.remove(project.id);
      removed += 1;
    } catch (error) {
      Sentry.captureException(error, {
        tags: { feature: "projects", stage: "guest-purge" },
        extra: { projectId: project.id },
      });
    }
  }

  return removed;
}

export async function updateGuestEditorState(projectId: string, guestToken: string, dto: UpdateEditorStateInput) {
  if (isForceSaveFailure()) {
    throw new ServiceUnavailableError(API_ERROR.SERVICE_UNAVAILABLE, {
      detail: "Test: forced editor save failure (unset FORCE_EDITOR_SAVE_FAILURE)",
    });
  }

  return withKeyedLock(`project:${projectId}`, async () => {
    const project = await assertGuestProject(projectId, guestToken);

    return updateEditorStateOnEntity(project, dto, { includeReusableFormats: false });
  });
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

  return withKeyedLock(`project-quota:${userId}`, async () => {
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

    const claimed = await getOwnedProject(projectId, userId);

    scheduleProjectThumbRefresh(claimed.id, computeProjectContentSignature(claimed));

    return toEditorState(claimed);
  });
}

async function updateEditorStateOnEntity(
  project: ProjectRow,
  dto: UpdateEditorStateInput,
  options: { includeReusableFormats?: boolean } = {},
) {
  // Optimistic concurrency: reject a save whose base revision no longer matches the stored one
  // (another tab/device saved in between) instead of silently clobbering it. Keyed off the content-save
  // revision, not Appwrite's `$updatedAt`, so a background thumbnail write between two of our own
  // single-tab autosaves doesn't spuriously 409 — see {@link projectEditorRevision}.
  if (dto.baseUpdatedAt && projectEditorRevision(project) !== dto.baseUpdatedAt) {
    throw new ConflictError(API_ERROR.EDITOR_STATE_CONFLICT);
  }

  const merged = dto.config ? mergeProjectConfig(project.config, dto.config) : project.config;
  const nextImageId = merged.background.imageId;

  await assertOwnedUserImage(project.ownerId, nextImageId);

  const name = dto.name?.trim() || project.name;
  const savedAt = new Date();

  await projectsRepo.update(project.id, {
    name,
    config: merged,
    lastSavedAt: savedAt,
  });

  const reloaded = await projectsRepo.findById(project.id);

  if (reloaded?.ownerId) {
    const nextSignature = computeProjectContentSignature(reloaded);

    if (nextSignature !== reloaded.thumbContentSignature) {
      scheduleProjectThumbRefresh(reloaded.id, nextSignature);
    }
  }

  return buildEditorStatePayload(reloaded!, {
    includeReusableFormats: options.includeReusableFormats ?? true,
  });
}

export async function getProjectSummary(projectId: string, userId: string) {
  return toProjectSummary(await getOwnedProject(projectId, userId));
}

export async function getEditorState(projectId: string, userId: string) {
  return buildEditorStatePayload(await getOwnedProject(projectId, userId));
}

export async function updateProjectMetadata(projectId: string, userId: string, dto: UpdateProjectInput) {
  // Same per-project lock as editor-state saves so a rename/metadata write and an
  // autosave can't interleave their read-modify-write of the config.
  return withKeyedLock(`project:${projectId}`, async () => {
    const project = await getOwnedProject(projectId, userId);
    const merged = dto.config ? mergeProjectConfig(project.config, dto.config) : project.config;

    await assertOwnedUserImage(userId, merged.background.imageId);

    const name = dto.name?.trim() || project.name;

    await projectsRepo.update(projectId, {
      name,
      config: merged,
    });

    const reloaded = await getOwnedProject(projectId, userId);
    const nextSignature = computeProjectContentSignature(reloaded);

    if (nextSignature !== reloaded.thumbContentSignature) {
      scheduleProjectThumbRefresh(reloaded.id, nextSignature);
    }

    return toProjectSummary(reloaded);
  });
}

export async function updateEditorState(projectId: string, userId: string, dto: UpdateEditorStateInput) {
  if (isForceSaveFailure()) {
    throw new ServiceUnavailableError(API_ERROR.SERVICE_UNAVAILABLE, {
      detail: "Test: forced editor save failure (unset FORCE_EDITOR_SAVE_FAILURE)",
    });
  }

  return withKeyedLock(`project:${projectId}`, async () => {
    const project = await getOwnedProject(projectId, userId);

    return updateEditorStateOnEntity(project, dto);
  });
}

export async function removeProject(projectId: string, userId: string): Promise<void> {
  await getOwnedProject(projectId, userId);
  await deleteTemplateBySourceProjectId(projectId);
  await projectsRepo.remove(projectId);
}
