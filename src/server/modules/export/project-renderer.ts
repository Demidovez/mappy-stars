import {
  normalizePosterBackgroundObjectFit,
  normalizePosterBackgroundObjectPosition,
  posterBackgroundSvgPreserveAspectRatio,
} from "@/server/modules/editor/poster-background";
import * as userImagesService from "@/server/modules/user-images/user-images-service";

import { renderElement } from "./element-renderers";
import { escapeAttribute } from "./svg-helpers";

import type { ProjectWithElements } from "./types";

async function renderPosterBackgroundLayer(project: ProjectWithElements): Promise<string> {
  if (project.posterBackgroundImageVisible === false) {
    return "";
  }

  const rawId = project.posterBackgroundUserImageId;
  const userImageId = typeof rawId === "string" ? rawId.trim() : "";
  const ownerId = project.ownerId;

  if (!ownerId || !userImageId) {
    return "";
  }

  const loaded = await userImagesService.readFileBufferForOwner(ownerId, userImageId);

  if (!loaded) {
    return "";
  }

  const fit = normalizePosterBackgroundObjectFit(project.posterBackgroundObjectFit);
  const position = normalizePosterBackgroundObjectPosition(project.posterBackgroundObjectPosition);
  const preserveAspectRatio = posterBackgroundSvgPreserveAspectRatio(fit, position);
  const href = `data:${loaded.mimeType};base64,${loaded.buffer.toString("base64")}`;
  const w = project.posterWidth;
  const h = project.posterHeight;

  return `
    <image
      x="0"
      y="0"
      width="${w}"
      height="${h}"
      href="${escapeAttribute(href)}"
      preserveAspectRatio="${escapeAttribute(preserveAspectRatio)}"
    />
  `.trim();
}

export async function renderProjectSvg(project: ProjectWithElements): Promise<string> {
  const sortedElements = [...project.elements]
    .filter((element) => element.visible !== false)
    .sort((left, right) => left.layerOrder - right.layerOrder);

  const [posterBackgroundLayer, ...renderedElementsParts] = await Promise.all([
    renderPosterBackgroundLayer(project),
    ...sortedElements.map(async (element) => renderElement(element, project)),
  ]);

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${project.posterWidth}" height="${project.posterHeight}" viewBox="0 0 ${project.posterWidth} ${project.posterHeight}">
      <rect width="100%" height="100%" fill="${escapeAttribute(project.backgroundColor)}" />
      ${posterBackgroundLayer}
      ${renderedElementsParts.join("\n")}
    </svg>
  `.trim();
}
