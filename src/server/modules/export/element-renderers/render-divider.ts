import * as userImagesService from "@/server/modules/user-images/user-images-service";
import { coerceDividerCustomShape } from "@/shared/lib/divider-shapes/custom-shape";
import { scaleTintedDividerShapeSvg, tintDividerShapeSvg } from "@/shared/lib/divider-shapes/tint-shape-svg";
import {
  buildDividerRenderSpec,
  coerceDividerPattern,
  coerceDividerType,
  dividerRenderSpecToSvg,
} from "@/shared/lib/divider-type";

import { readBuiltinDividerShapeSvg } from "../divider-shape-assets";
import { clampOpacity, escapeAttribute, stringifyConfigField } from "../svg-helpers";

import type { ProjectRow } from "../types";
import type { RenderableElement } from "./types";

async function loadCustomShapeSvg(element: RenderableElement, project: ProjectRow): Promise<null | string> {
  const customShape = coerceDividerCustomShape(element.config.customShape);

  if (customShape.kind === "builtin") {
    return readBuiltinDividerShapeSvg(customShape.builtinId);
  }

  const ownerId = project.ownerId;
  const userImageId = customShape.userImageId.trim();

  if (!ownerId || !userImageId) {
    return null;
  }

  const loaded = await userImagesService.readFileBufferForOwner(ownerId, userImageId);

  if (loaded?.mimeType !== "image/svg+xml") {
    return null;
  }

  return loaded.buffer.toString("utf8");
}

export async function renderDivider(element: RenderableElement, project: ProjectRow): Promise<string> {
  const color = escapeAttribute(stringifyConfigField(element.config.color, "#000000"));
  const opacityPercent = Math.min(100, Math.max(0, Number(element.config.opacity ?? 100)));
  const opacity = clampOpacity(opacityPercent);
  const dividerType = coerceDividerType(element.config.type);

  if (dividerType === "custom-shape") {
    const rawSvg = await loadCustomShapeSvg(element, project);

    if (!rawSvg) {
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

    const tinted = tintDividerShapeSvg(rawSvg, color, opacityPercent);

    return scaleTintedDividerShapeSvg(tinted, element.width, element.height, element.x, element.y);
  }

  const spec = buildDividerRenderSpec(
    dividerType,
    element.width,
    element.height,
    coerceDividerPattern(element.config.pattern),
  );

  return dividerRenderSpecToSvg(spec, color, opacity, element.x, element.y);
}
