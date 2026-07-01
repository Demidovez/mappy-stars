import {
  normalizePosterBackgroundObjectFit,
  normalizePosterBackgroundObjectPosition,
  posterBackgroundSvgPreserveAspectRatio,
} from "@/server/modules/editor/poster-background";
import * as userImagesService from "@/server/modules/user-images/user-images-service";

import { escapeAttribute } from "../svg-helpers";

import type { ProjectRow } from "../types";
import type { RenderableElement } from "./types";

function renderImagePlaceholder(element: RenderableElement): string {
  return `
    <rect
      x="${element.x}"
      y="${element.y}"
      width="${element.width}"
      height="${element.height}"
      fill="#1e293b"
      opacity="0.35"
    />
  `.trim();
}

export async function renderUserImage(element: RenderableElement, project: ProjectRow): Promise<string> {
  const cfg = element.config;
  const userImageId = typeof cfg.userImageId === "string" ? cfg.userImageId.trim() : "";
  const objectFit = normalizePosterBackgroundObjectFit(cfg.objectFit);
  const objectPosition = normalizePosterBackgroundObjectPosition(cfg.objectPosition);
  const preserveAspectRatio = posterBackgroundSvgPreserveAspectRatio(objectFit, objectPosition);
  const ownerId = project.ownerId;

  if (!ownerId || !userImageId) {
    return renderImagePlaceholder(element);
  }

  const loaded = await userImagesService.readFileBufferForOwner(ownerId, userImageId);

  if (!loaded) {
    return renderImagePlaceholder(element);
  }

  const href = `data:${loaded.mimeType};base64,${loaded.buffer.toString("base64")}`;

  return `
    <image
      x="${element.x}"
      y="${element.y}"
      width="${element.width}"
      height="${element.height}"
      href="${escapeAttribute(href)}"
      preserveAspectRatio="${escapeAttribute(preserveAspectRatio)}"
    />
  `.trim();
}
