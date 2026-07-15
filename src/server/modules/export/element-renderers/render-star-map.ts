import { getStarMapSvgWithOverrides } from "@/server/modules/projects/star-map-service";

import type { ProjectRow } from "../types";
import type { RenderableElement } from "./types";

export async function renderStarMap(element: RenderableElement, project: ProjectRow): Promise<string> {
  const svg = await getStarMapSvgWithOverrides(project.id, "", element.config);
  const base64 = Buffer.from(svg).toString("base64");
  const svgDataUrl = `data:image/svg+xml;base64,${base64}`;

  return `
    <image
      x="${element.x}"
      y="${element.y}"
      width="${element.width}"
      height="${element.height}"
      href="${svgDataUrl}"
      preserveAspectRatio="xMidYMid meet"
    />
  `.trim();
}
