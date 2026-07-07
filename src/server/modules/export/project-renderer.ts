import {
  normalizePosterBackgroundObjectFit,
  normalizePosterBackgroundObjectPosition,
  posterBackgroundSvgPreserveAspectRatio,
} from "@/server/modules/editor/poster-background";
import * as userImagesService from "@/server/modules/user-images/user-images-service";

import { renderElement } from "./element-renderers";
import { loadExportFontRegistry } from "./load-export-font-registry";
import { escapeAttribute } from "./svg-helpers";

import type { ProjectRow } from "./types";

async function renderPosterBackgroundLayer(project: ProjectRow): Promise<string> {
  const { background, width, height } = project.config;

  if (background.imageVisible === false) {
    return "";
  }

  const userImageId = background.imageId?.trim() ?? "";
  const ownerId = project.ownerId;

  if (!ownerId || !userImageId) {
    return "";
  }

  const loaded = await userImagesService.readFileBufferForOwner(ownerId, userImageId);

  if (!loaded) {
    return "";
  }

  const fit = normalizePosterBackgroundObjectFit(background.objectFit);
  const position = normalizePosterBackgroundObjectPosition(background.objectPosition);
  const preserveAspectRatio = posterBackgroundSvgPreserveAspectRatio(fit, position);
  const href = `data:${loaded.mimeType};base64,${loaded.buffer.toString("base64")}`;

  return `
    <image
      x="0"
      y="0"
      width="${width}"
      height="${height}"
      href="${escapeAttribute(href)}"
      preserveAspectRatio="${escapeAttribute(preserveAspectRatio)}"
    />
  `.trim();
}

export async function renderProjectSvg(project: ProjectRow): Promise<string> {
  const { width, height, background, elements } = project.config;
  const fonts = await loadExportFontRegistry(project);

  const sortedElements = [...elements]
    .filter((element) => element.visible !== false)
    .sort((left, right) => left.layerOrder - right.layerOrder);

  const [posterBackgroundLayer, ...renderedElementsParts] = await Promise.all([
    renderPosterBackgroundLayer(project),
    ...sortedElements.map(async (element) => renderElement(element, project, fonts)),
  ]);

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <rect width="100%" height="100%" fill="${escapeAttribute(background.color)}" />
      ${posterBackgroundLayer}
      ${renderedElementsParts.join("\n")}
    </svg>
  `.trim();
}
