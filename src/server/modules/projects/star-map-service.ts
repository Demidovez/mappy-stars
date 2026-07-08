import { getEnvNumber } from "@/server/config/env";
import * as projectsRepo from "@/server/db/repositories/projects";
import { createSemaphore } from "@/server/lib/semaphore";
import { ProjectElementType } from "@/server/modules/common/enums";
import { normalizeStarMapElementConfig } from "@/server/modules/editor/editor-service";
import { renderStarMapSkeleton } from "@/server/star-map";

import { assertGuestProject, getOwnedProject } from "./project-access";
import { buildStarMapServicePayload } from "./star-map-service-payload";
import { bakeStarMapSkeleton } from "./star-map-skeleton-bake";

import type { EditorElement } from "@/entities/project/types";

/**
 * Bounds how many star-map skeletons render at once. Rendering spins up jsdom +
 * the Celestial engine (heavy CPU/memory), so concurrent requests queue here
 * instead of piling up and exhausting the container — the DoS guard for the
 * preview/POST/guest render endpoints, which are otherwise unbounded.
 *
 * This is a DISTINCT instance from the export render semaphore. The export path
 * already holds its own semaphore while its artifact render calls into this one
 * (render-star-map.ts), so sharing a single instance would self-deadlock. Override
 * with STAR_MAP_RENDER_MAX_CONCURRENCY.
 */
const STAR_MAP_RENDER_CONCURRENCY = Math.max(1, Math.floor(getEnvNumber("STAR_MAP_RENDER_MAX_CONCURRENCY", 2)));
const renderSemaphore = createSemaphore(STAR_MAP_RENDER_CONCURRENCY);

async function findStarMapElement(projectId: string): Promise<EditorElement | null> {
  const project = await projectsRepo.findById(projectId);

  if (!project) {
    return null;
  }

  return project.config.elements.find((element) => element.type === ProjectElementType.StarMap) ?? null;
}

async function getStarMapSkeletonRaw(
  element: EditorElement | null,
  overrides: Record<string, unknown> | undefined,
): Promise<string> {
  const base = element ? element.config : {};
  const merged: Record<string, unknown> = overrides ? { ...base, ...overrides } : { ...base };

  const payload = buildStarMapServicePayload(
    merged,
    element as null | { config?: Record<string, unknown>; height?: number; width?: number },
  );

  return renderSemaphore.run(() => renderStarMapSkeleton(payload));
}

async function renderStarMapSvgFor(
  element: EditorElement | null,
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

/**
 * Guest-authorized star-map render. The image URL is used as an `<img src>`, which
 * can't send the X-Guest-Token header, so the token arrives as a query param and is
 * validated here — closing the previously unauthenticated PII/CPU leak.
 */
export async function getGuestStarMapSvg(projectId: string, guestToken: string): Promise<string> {
  await assertGuestProject(projectId, guestToken);

  return getStarMapSvg(projectId);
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

export async function getGuestStarMapSvgWithOverrides(
  projectId: string,
  guestToken: string,
  overrides: Record<string, unknown>,
): Promise<string> {
  await assertGuestProject(projectId, guestToken);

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

/** Guest-authorized live preview skeleton (X-Guest-Token on fetch). */
export async function getGuestStarMapSkeletonSvgWithOverrides(
  projectId: string,
  guestToken: string,
  overrides: Record<string, unknown>,
): Promise<string> {
  await assertGuestProject(projectId, guestToken);

  const element = await findStarMapElement(projectId);

  return getStarMapSkeletonRaw(element, overrides);
}
