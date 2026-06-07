import { randomBytes } from "node:crypto";

import { and, desc, eq, isNull, type SQL } from "drizzle-orm";

import { hashGuestToken, verifyGuestToken } from "@/server/auth/guest-token";
import { getEnv } from "@/server/config/env";
import { db } from "@/server/db";
import {
  projectElements,
  projects,
  type ProjectElementRow,
  type ProjectRow,
} from "@/server/db/schema";
import {
  ForbiddenError,
  NotFoundError,
  ServiceUnavailableError,
} from "@/server/http/errors";
import { ProjectElementType } from "@/server/modules/common/enums";
import {
  createStarterElements,
  normalizeCanvasSettings,
  normalizeElements,
  normalizeStarMapElementConfig,
  type NormalizedCanvasSettings,
} from "@/server/modules/editor/editor-service";
import { renderStarMapSkeleton } from "@/server/star-map";

import { buildStarMapServicePayload } from "./star-map-service-payload";
import { bakeStarMapSkeleton } from "./star-map-skeleton-bake";

import type { CreateProjectInput, UpdateProjectInput } from "./schemas";
import type { UpdateEditorStateInput } from "@/server/modules/editor/schemas";
import type { NormalizedElement } from "@/server/modules/editor/types";

const GUEST_PROJECT_TOKEN_TTL_DAYS = 30;

type ProjectWithElements = ProjectRow & { elements: ProjectElementRow[] };

function isForceSaveFailure(): boolean {
  const v = getEnv("FORCE_EDITOR_SAVE_FAILURE");

  return v === "true" || v === "1";
}

function sortElements<T extends { layerOrder: number }>(elements: T[]): T[] {
  return [...elements].sort((a, b) => a.layerOrder - b.layerOrder);
}

function canvasColumns(canvas: NormalizedCanvasSettings) {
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

function toProjectSummary(project: ProjectWithElements) {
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
  };
}

function toEditorState(project: ProjectWithElements) {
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
    posterBackgroundImageVisible:
      project.posterBackgroundImageVisible !== false,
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

async function loadProject(where: SQL): Promise<ProjectWithElements | null> {
  const row = await db.query.projects.findFirst({
    where,
    with: { elements: true },
  });

  return (row as ProjectWithElements | undefined) ?? null;
}

async function insertElements(
  projectId: string,
  elements: NormalizedElement[],
): Promise<void> {
  if (elements.length === 0) return;
  await db.insert(projectElements).values(
    elements.map((e) => ({
      id: e.id,
      projectId,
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

export async function getOwnedProject(
  projectId: string,
  userId: string,
): Promise<ProjectWithElements> {
  const project = await loadProject(
    and(eq(projects.id, projectId), eq(projects.ownerId, userId))!,
  );

  if (!project) {
    throw new NotFoundError("Project not found");
  }

  project.elements = sortElements(project.elements);

  return project;
}

async function assertGuestProject(
  projectId: string,
  guestToken: string,
): Promise<ProjectWithElements> {
  const project = await loadProject(
    and(eq(projects.id, projectId), isNull(projects.ownerId))!,
  );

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

  await insertElements(created!.id, createStarterElements(canvas));

  return toEditorState(await getOwnedProject(created!.id, userId));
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

  await insertElements(created!.id, createStarterElements(canvas));

  const loaded = await loadProject(eq(projects.id, created!.id));

  return { ...toEditorState(loaded!), guestToken: plainToken };
}

export async function getGuestEditorState(
  projectId: string,
  guestToken: string,
) {
  const project = await assertGuestProject(projectId, guestToken);

  return toEditorState(project);
}

export async function updateGuestEditorState(
  projectId: string,
  guestToken: string,
  dto: UpdateEditorStateInput,
) {
  if (isForceSaveFailure()) {
    throw new ServiceUnavailableError(
      "Test: forced editor save failure (unset FORCE_EDITOR_SAVE_FAILURE)",
    );
  }

  const project = await assertGuestProject(projectId, guestToken);

  return updateEditorStateOnEntity(project, dto);
}

export async function claimGuestProject(
  projectId: string,
  guestToken: string,
  userId: string,
) {
  const project = await loadProject(
    and(eq(projects.id, projectId), isNull(projects.ownerId))!,
  );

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

async function updateEditorStateOnEntity(
  project: ProjectWithElements,
  dto: UpdateEditorStateInput,
) {
  const canvas = normalizeCanvasSettings({
    posterWidth: dto.posterWidth ?? project.posterWidth,
    posterHeight: dto.posterHeight ?? project.posterHeight,
    backgroundColor: dto.backgroundColor ?? project.backgroundColor,
    posterBackgroundUserImageId:
      dto.posterBackgroundUserImageId !== undefined
        ? dto.posterBackgroundUserImageId
        : project.posterBackgroundUserImageId,
    posterBackgroundObjectFit:
      dto.posterBackgroundObjectFit !== undefined
        ? dto.posterBackgroundObjectFit
        : project.posterBackgroundObjectFit,
    posterBackgroundObjectPosition:
      dto.posterBackgroundObjectPosition !== undefined
        ? dto.posterBackgroundObjectPosition
        : project.posterBackgroundObjectPosition,
    posterBackgroundImageVisible:
      dto.posterBackgroundImageVisible !== undefined
        ? dto.posterBackgroundImageVisible
        : project.posterBackgroundImageVisible,
  });

  const name = dto.name?.trim() || project.name;

  const description =
    dto.description !== undefined && dto.description !== null
      ? dto.description.trim() || null
      : project.description;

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
      await tx
        .delete(projectElements)
        .where(eq(projectElements.projectId, project.id));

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

export async function updateProjectMetadata(
  projectId: string,
  userId: string,
  dto: UpdateProjectInput,
) {
  const project = await getOwnedProject(projectId, userId);

  const canvas = normalizeCanvasSettings({
    posterWidth: dto.posterWidth ?? project.posterWidth,
    posterHeight: dto.posterHeight ?? project.posterHeight,
    backgroundColor: dto.backgroundColor ?? project.backgroundColor,
    posterBackgroundUserImageId:
      dto.posterBackgroundUserImageId !== undefined
        ? dto.posterBackgroundUserImageId
        : project.posterBackgroundUserImageId,
    posterBackgroundObjectFit:
      dto.posterBackgroundObjectFit !== undefined
        ? dto.posterBackgroundObjectFit
        : project.posterBackgroundObjectFit,
    posterBackgroundObjectPosition:
      dto.posterBackgroundObjectPosition !== undefined
        ? dto.posterBackgroundObjectPosition
        : project.posterBackgroundObjectPosition,
    posterBackgroundImageVisible:
      dto.posterBackgroundImageVisible !== undefined
        ? dto.posterBackgroundImageVisible
        : project.posterBackgroundImageVisible,
  });

  const name = dto.name?.trim() || project.name;

  const description =
    dto.description !== undefined && dto.description !== null
      ? dto.description.trim() || null
      : project.description;

  await db
    .update(projects)
    .set({ name, description, ...canvasColumns(canvas), updatedAt: new Date() })
    .where(eq(projects.id, projectId));

  return toProjectSummary(await getOwnedProject(projectId, userId));
}

export async function updateEditorState(
  projectId: string,
  userId: string,
  dto: UpdateEditorStateInput,
) {
  if (isForceSaveFailure()) {
    throw new ServiceUnavailableError(
      "Test: forced editor save failure (unset FORCE_EDITOR_SAVE_FAILURE)",
    );
  }

  const project = await getOwnedProject(projectId, userId);

  return updateEditorStateOnEntity(project, dto);
}

export async function removeProject(
  projectId: string,
  userId: string,
): Promise<void> {
  await getOwnedProject(projectId, userId);
  await db.delete(projects).where(eq(projects.id, projectId));
}

async function findStarMapElement(
  projectId: string,
): Promise<ProjectElementRow | null> {
  const row = await db.query.projectElements.findFirst({
    where: and(
      eq(projectElements.projectId, projectId),
      eq(projectElements.type, ProjectElementType.StarMap),
    ),
  });

  return row ?? null;
}

async function getStarMapSkeletonRaw(
  element: ProjectElementRow | null,
  overrides: Record<string, unknown> | undefined,
): Promise<string> {
  const base = (element?.config as Record<string, unknown>) ?? {};

  const merged: Record<string, unknown> = overrides
    ? { ...base, ...overrides }
    : { ...base };

  const payload = buildStarMapServicePayload(merged, element);

  return renderStarMapSkeleton(payload);
}

async function renderStarMapSvgFor(
  element: ProjectElementRow | null,
  overrides: Record<string, unknown> | undefined,
): Promise<string> {
  const base = (element?.config as Record<string, unknown>) ?? {};

  const merged: Record<string, unknown> = overrides
    ? { ...base, ...overrides }
    : { ...base };

  const svgRaw = await getStarMapSkeletonRaw(element, overrides);
  const normalized = normalizeStarMapElementConfig(merged);

  return bakeStarMapSkeleton(svgRaw, normalized);
}

export async function getStarMapSvg(projectId: string): Promise<string> {
  const element = await findStarMapElement(projectId);

  return renderStarMapSvgFor(element, undefined);
}

export async function getStarMapSvgWithOverrides(
  projectId: string,
  userId: string,
  overrides: Record<string, unknown>,
): Promise<string> {
  if (userId) {
    await getOwnedProject(projectId, userId);
  }

  const element = await findStarMapElement(projectId);

  return renderStarMapSvgFor(element, overrides);
}

/** Raw skeleton without server bake (client applies theme for faster preview). */
export async function getStarMapSkeletonSvgWithOverrides(
  projectId: string,
  userId: string,
  overrides: Record<string, unknown>,
): Promise<string> {
  if (userId) {
    await getOwnedProject(projectId, userId);
  }

  const element = await findStarMapElement(projectId);

  return getStarMapSkeletonRaw(element, overrides);
}
