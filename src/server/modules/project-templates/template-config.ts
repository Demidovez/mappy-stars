import { randomUUID } from "node:crypto";

import { defaultDividerCustomShapeSource } from "@/shared/lib/divider-shapes/custom-shape";

import type { EditorElement, ProjectConfig } from "@/entities/project/types";

export function cloneElementsWithNewIds(elements: EditorElement[]): EditorElement[] {
  return elements.map(
    (element): EditorElement => ({
      ...element,
      id: randomUUID(),
    }),
  );
}

/**
 * Strips user-gallery references from a template config so a cloned project does not
 * point at another user's private images.
 */
export function sanitizeTemplateConfigForNewOwner(config: ProjectConfig): ProjectConfig {
  const next = structuredClone(config);

  if (next.background.imageId) {
    next.background.imageId = null;
  }

  for (const element of next.elements) {
    if (element.type === "image") {
      const imageConfig = element.config as { userImageId?: string };

      imageConfig.userImageId = "";
      continue;
    }

    if (element.type === "divider") {
      const dividerConfig = element.config as { customShape?: unknown };

      if (
        dividerConfig.customShape &&
        typeof dividerConfig.customShape === "object" &&
        (dividerConfig.customShape as { kind?: string }).kind === "user"
      ) {
        dividerConfig.customShape = defaultDividerCustomShapeSource();
      }
    }
  }

  return next;
}

export function snapshotProjectConfig(config: ProjectConfig): ProjectConfig {
  return structuredClone(config);
}

export function buildProjectConfigFromTemplate(templateConfig: ProjectConfig): ProjectConfig {
  const sanitized = sanitizeTemplateConfigForNewOwner(templateConfig);

  return {
    ...sanitized,
    elements: cloneElementsWithNewIds(sanitized.elements),
  };
}
