import {
  createStarterElements,
  normalizeBackground,
  normalizeDimensions,
  normalizeElements,
} from "@/server/modules/editor/editor-service";

import type { NormalizedElement } from "./types";
import type { EditorElement, PosterBackground, ProjectConfig } from "@/entities/project/types";

export const PROJECT_CONFIG_VERSION = 1 as const;

export function defaultPosterBackground(): PosterBackground {
  return normalizeBackground({});
}

export function createDefaultProjectConfig(): ProjectConfig {
  const dimensions = normalizeDimensions({});
  const background = normalizeBackground({});
  const canvas = { ...dimensions, background };

  return {
    version: PROJECT_CONFIG_VERSION,
    ...dimensions,
    background,
    elements: createStarterElements(canvas) as unknown as EditorElement[],
  };
}

export function parseProjectConfig(raw: unknown): ProjectConfig {
  const input = typeof raw === "string" ? safeJsonParse(raw) : raw;
  const record = input && typeof input === "object" ? (input as Record<string, unknown>) : {};

  const dimensions = normalizeDimensions({
    width: typeof record.width === "number" ? record.width : undefined,
    height: typeof record.height === "number" ? record.height : undefined,
  });

  const background = normalizeBackground(record.background);
  const rawElements = Array.isArray(record.elements) ? record.elements : [];
  const elements = normalizeElements(rawElements, { ...dimensions, background });

  return {
    version: PROJECT_CONFIG_VERSION,
    ...dimensions,
    background,
    elements: elements as unknown as EditorElement[],
  };
}

export function serializeProjectConfig(config: ProjectConfig): string {
  return JSON.stringify(config);
}

export type ProjectConfigInput = {
  background?: Partial<PosterBackground>;
  elements?: Parameters<typeof normalizeElements>[0];
  height?: number;
  width?: number;
};

export function mergeProjectConfig(existing: ProjectConfig, input: ProjectConfigInput): ProjectConfig {
  const dimensions = normalizeDimensions({
    width: input.width ?? existing.width,
    height: input.height ?? existing.height,
  });

  const background = normalizeBackground({
    ...existing.background,
    ...input.background,
  });

  const canvas = { ...dimensions, background };

  const elements = input.elements
    ? (normalizeElements(input.elements, canvas) as unknown as EditorElement[])
    : existing.elements;

  return {
    version: PROJECT_CONFIG_VERSION,
    ...dimensions,
    background,
    elements,
  };
}

export function projectConfigToElements(config: ProjectConfig): NormalizedElement[] {
  return config.elements.map((element, index) => ({
    id: element.id,
    type: element.type,
    name: element.name,
    layerOrder: index,
    x: element.x,
    y: element.y,
    width: element.width,
    height: element.height,
    rotation: element.rotation,
    locked: element.locked,
    visible: element.visible !== false,
    config: element.config as unknown as Record<string, unknown>,
  }));
}

function safeJsonParse(value: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}
