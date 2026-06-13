import * as projectsRepo from "@/server/db/repositories/projects";
import { type ProjectElementRow } from "@/server/db/types";
import { ProjectElementType } from "@/server/modules/common/enums";
import { normalizeStarMapElementConfig } from "@/server/modules/editor/editor-service";
import { renderStarMapSkeleton } from "@/server/star-map";

import { getOwnedProject } from "./project-access";
import { buildStarMapServicePayload } from "./star-map-service-payload";
import { bakeStarMapSkeleton } from "./star-map-skeleton-bake";

async function findStarMapElement(projectId: string): Promise<null | ProjectElementRow> {
  const project = await projectsRepo.findById(projectId);

  if (!project) {
    return null;
  }

  return project.elements.find((element) => element.type === ProjectElementType.StarMap) ?? null;
}

async function getStarMapSkeletonRaw(
  element: null | ProjectElementRow,
  overrides: Record<string, unknown> | undefined,
): Promise<string> {
  const base = element ? element.config : {};
  const merged: Record<string, unknown> = overrides ? { ...base, ...overrides } : { ...base };
  const payload = buildStarMapServicePayload(merged, element);

  return renderStarMapSkeleton(payload);
}

async function renderStarMapSvgFor(
  element: null | ProjectElementRow,
  overrides: Record<string, unknown> | undefined,
): Promise<string> {
  const base = element ? element.config : {};
  const merged: Record<string, unknown> = overrides ? { ...base, ...overrides } : { ...base };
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
