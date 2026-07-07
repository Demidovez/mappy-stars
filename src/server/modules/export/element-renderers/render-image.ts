import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  normalizePosterBackgroundObjectFit,
  normalizePosterBackgroundObjectPosition,
  posterBackgroundSvgPreserveAspectRatio,
} from "@/server/modules/editor/poster-background";
import * as userImagesService from "@/server/modules/user-images/user-images-service";
import { DEFAULT_IMAGE_ELEMENT_FILENAME } from "@/shared/lib/default-image-element";

import { escapeAttribute } from "../svg-helpers";

import type { ProjectRow } from "../types";
import type { RenderableElement } from "./types";

let cachedDefaultImageElementHref: null | string = null;

async function defaultImageElementHref(): Promise<string> {
  if (cachedDefaultImageElementHref) {
    return cachedDefaultImageElementHref;
  }

  const filePath = path.join(process.cwd(), "public", DEFAULT_IMAGE_ELEMENT_FILENAME);
  const buffer = await readFile(filePath);

  cachedDefaultImageElementHref = `data:image/svg+xml;base64,${buffer.toString("base64")}`;

  return cachedDefaultImageElementHref;
}

function renderRasterImage(element: RenderableElement, href: string, preserveAspectRatio: string): string {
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

export async function renderUserImage(element: RenderableElement, project: ProjectRow): Promise<string> {
  const cfg = element.config;
  const userImageId = typeof cfg.userImageId === "string" ? cfg.userImageId.trim() : "";
  const objectFit = normalizePosterBackgroundObjectFit(cfg.objectFit);
  const objectPosition = normalizePosterBackgroundObjectPosition(cfg.objectPosition);
  const preserveAspectRatio = posterBackgroundSvgPreserveAspectRatio(objectFit, objectPosition);
  const ownerId = project.ownerId;

  if (!ownerId || !userImageId) {
    return renderRasterImage(element, await defaultImageElementHref(), preserveAspectRatio);
  }

  const loaded = await userImagesService.readFileBufferForOwner(ownerId, userImageId);

  if (!loaded) {
    return renderRasterImage(element, await defaultImageElementHref(), preserveAspectRatio);
  }

  const href = `data:${loaded.mimeType};base64,${loaded.buffer.toString("base64")}`;

  return renderRasterImage(element, href, preserveAspectRatio);
}
