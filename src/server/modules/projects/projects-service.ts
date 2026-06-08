import { randomBytes } from "node:crypto";

import { and, desc, eq, isNull } from "drizzle-orm";

import { hashGuestToken, verifyGuestToken } from "@/server/auth/guest-token";
import { getEnv } from "@/server/config/env";
import { db } from "@/server/db";
import { projectElements, projects } from "@/server/db/schema";
import { ForbiddenError, NotFoundError, ServiceUnavailableError } from "@/server/http/errors";
import {
  createStarterElements,
  normalizeCanvasSettings,
  normalizeElements,
} from "@/server/modules/editor/editor-service";

import { assertGuestProject, getOwnedProject } from "./project-access";
import { insertElements, loadProject } from "./project-repository";
import { canvasColumns, toEditorState, toProjectSummary } from "./project-serializers";

import type { CreateProjectInput, UpdateProjectInput } from "./schemas";
import type { ProjectWithElements } from "./types";
import type { UpdateEditorStateInput } from "@/server/modules/editor/schemas";

export { getOwnedProject } from "./project-access";
export { getStarMapSkeletonSvgWithOverrides, getStarMapSvg, getStarMapSvgWithOverrides } from "./star-map-service";

const GUEST_PROJECT_TOKEN_TTL_DAYS = 30;

function isForceSaveFailure(): boolean {
  const v = getEnv("FORCE_EDITOR_SAVE_FAILURE");

  return v === "true" || v === "1";
}

export async function listForUser(userId: string) {
  const rows = (await db.query.projects.findMany({
    where: eq(projects.ownerId, userId),
    orderBy: desc(projects.updatedAt),
    with: { elements: true },
  })) as ProjectWithElements[];

  return rows.map((project) => toProjectSummary(project));
}

export async function createForUser(userId: string, dto: CreateProjectInput) {
  const canvas = normalizeCanvasSettings({});

  const [created] = await db
    .insert(projects)
    .values({
      ownerId: userId,
      name: dto.name?.trim() || "Untitled poster",
      description: dto.description?.trim() || null,
      ...canvasColumns(canvas),
    })
    .returning({ id: projects.id });

  if (created === undefined) {
    throw new Error("Failed to create project");
  }

  await insertElements(created.id, createStarterElements(canvas));

  return toEditorState(await getOwnedProject(created.id, userId));
}

export async function createGuestProject(dto: CreateProjectInput) {
  const plainToken = randomBytes(32).toString("base64url");
  const tokenHash = hashGuestToken(plainToken);
  const expiresAt = new Date();

  expiresAt.setDate(expiresAt.getDate() + GUEST_PROJECT_TOKEN_TTL_DAYS);

  const canvas = normalizeCanvasSettings({});

  const [created] = await db
    .insert(projects)
    .values({
      ownerId: null,
      guestTokenHash: tokenHash,
      guestTokenExpiresAt: expiresAt,
      name: dto.name?.trim() || "Untitled poster",
      description: dto.description?.trim() || null,
      ...canvasColumns(canvas),
    })
    .returning({ id: projects.id });

  if (created === undefined) {
    throw new Error("Failed to create project");
  }

  await insertElements(created.id, createStarterElements(canvas));

  const loaded = await loadProject(eq(projects.id, created.id));

  return { ...toEditorState(loaded!), guestToken: plainToken };
}

export async function getGuestEditorState(projectId: string, guestToken: string) {
  const project = await assertGuestProject(projectId, guestToken);

  return toEditorState(project);
}

export async function updateGuestEditorState(projectId: string, guestToken: string, dto: UpdateEditorStateInput) {
  if (isForceSaveFailure()) {
    throw new ServiceUnavailableError("Test: forced editor save failure (unset FORCE_EDITOR_SAVE_FAILURE)");
  }

  const project = await assertGuestProject(projectId, guestToken);

  return updateEditorStateOnEntity(project, dto);
}

export async function claimGuestProject(projectId: string, guestToken: string, userId: string) {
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

  await db
    .update(projects)
    .set({
      ownerId: userId,
      guestTokenHash: null,
      guestTokenExpiresAt: null,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, projectId));

  return toEditorState(await getOwnedProject(projectId, userId));
}

async function updateEditorStateOnEntity(project: ProjectWithElements, dto: UpdateEditorStateInput) {
  const canvas = normalizeCanvasSettings({
    posterWidth: dto.posterWidth ?? project.posterWidth,
    posterHeight: dto.posterHeight ?? project.posterHeight,
    backgroundColor: dto.backgroundColor ?? project.backgroundColor,
    posterBackgroundUserImageId:
      dto.posterBackgroundUserImageId !== undefined
        ? dto.posterBackgroundUserImageId
        : project.posterBackgroundUserImageId,
    posterBackgroundObjectFit: dto.posterBackgroundObjectFit ?? project.posterBackgroundObjectFit,
    posterBackgroundObjectPosition: dto.posterBackgroundObjectPosition ?? project.posterBackgroundObjectPosition,
    posterBackgroundImageVisible: dto.posterBackgroundImageVisible ?? project.posterBackgroundImageVisible,
  });

  const name = dto.name?.trim() || project.name;
  const description = dto.description !== undefined ? dto.description.trim() || null : project.description;

  await db.transaction(async (tx) => {
    await tx
      .update(projects)
      .set({
        name,
        description,
        ...canvasColumns(canvas),
        updatedAt: new Date(),
      })
      .where(eq(projects.id, project.id));

    if (dto.elements) {
      const nextElements = normalizeElements(dto.elements, canvas);

      // Replace the element set: orphan-delete + upsert is equivalent to
      // wiping and re-inserting the normalized set (ids are preserved).
      await tx.delete(projectElements).where(eq(projectElements.projectId, project.id));

      if (nextElements.length > 0) {
        await tx.insert(projectElements).values(
          nextElements.map((e) => ({
            id: e.id,
            projectId: project.id,
            type: e.type,
            name: e.name,
            layerOrder: e.layerOrder,
            x: e.x,
            y: e.y,
            width: e.width,
            height: e.height,
            rotation: e.rotation,
            locked: e.locked,
            visible: e.visible,
            config: e.config,
          })),
        );
      }
    }
  });

  const reloaded = await loadProject(eq(projects.id, project.id));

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

  const canvas = normalizeCanvasSettings({
    posterWidth: dto.posterWidth ?? project.posterWidth,
    posterHeight: dto.posterHeight ?? project.posterHeight,
    backgroundColor: dto.backgroundColor ?? project.backgroundColor,
    posterBackgroundUserImageId:
      dto.posterBackgroundUserImageId !== undefined
        ? dto.posterBackgroundUserImageId
        : project.posterBackgroundUserImageId,
    posterBackgroundObjectFit: dto.posterBackgroundObjectFit ?? project.posterBackgroundObjectFit,
    posterBackgroundObjectPosition: dto.posterBackgroundObjectPosition ?? project.posterBackgroundObjectPosition,
    posterBackgroundImageVisible: dto.posterBackgroundImageVisible ?? project.posterBackgroundImageVisible,
  });

  const name = dto.name?.trim() || project.name;
  const description = dto.description !== undefined ? dto.description.trim() || null : project.description;

  await db
    .update(projects)
    .set({ name, description, ...canvasColumns(canvas), updatedAt: new Date() })
    .where(eq(projects.id, projectId));

  return toProjectSummary(await getOwnedProject(projectId, userId));
}

export async function updateEditorState(projectId: string, userId: string, dto: UpdateEditorStateInput) {
  if (isForceSaveFailure()) {
    throw new ServiceUnavailableError("Test: forced editor save failure (unset FORCE_EDITOR_SAVE_FAILURE)");
  }

  const project = await getOwnedProject(projectId, userId);

  return updateEditorStateOnEntity(project, dto);
}

export async function removeProject(projectId: string, userId: string): Promise<void> {
  await getOwnedProject(projectId, userId);
  await db.delete(projects).where(eq(projects.id, projectId));
}
