import * as projectsService from "@/server/modules/projects/projects-service";

import { escapeAttribute, starMapRingDashAttributes } from "../svg-helpers";

import type { ProjectRow } from "../types";
import type { RenderableElement } from "./types";

function renderStarMapRingOverlays(element: RenderableElement): string {
  const rawFrames = element.config.mapRingFrames;

  if (!Array.isArray(rawFrames) || rawFrames.length === 0) {
    return "";
  }

  const w = element.width;
  const h = element.height;
  const cx = element.x + w / 2;
  const cy = element.y + h / 2;
  const R0 = Math.min(w, h) / 2;

  type Parsed = {
    color: string;
    inset: number;
    lineStyle: "dashed" | "dotted" | "solid";
    rCenter: number;
    strokeWidth: number;
  };

  const parsed: Parsed[] = [];

  for (const item of rawFrames) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const row = item as Record<string, unknown>;
    const insetNum = Number(row.inset);
    const inset = Number.isFinite(insetNum) ? insetNum : 0;
    const swNum = Number(row.strokeWidth);
    const strokeWidth = Number.isFinite(swNum) && swNum >= 0 ? Math.min(swNum, 256) : 2;
    const colorRaw = typeof row.color === "string" ? row.color : "#cbd5e1";
    const hex6or8 = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
    const color = hex6or8.test(colorRaw) ? colorRaw : "#cbd5e1";
    const ls = row.lineStyle;
    const lineStyle = ls === "dashed" || ls === "dotted" || ls === "solid" ? ls : "solid";
    const rCenter = Math.max(0, R0 - inset - strokeWidth / 2);

    parsed.push({ inset, strokeWidth, color, lineStyle, rCenter });
  }

  parsed.sort((a, b) => b.rCenter - a.rCenter);

  const circles = parsed.map((p) => {
    const dash = starMapRingDashAttributes(p.lineStyle, p.strokeWidth);

    const dashAttr =
      dash.strokeDasharray !== undefined ? ` stroke-dasharray="${escapeAttribute(dash.strokeDasharray)}"` : "";

    const capAttr = dash.strokeLinecap !== undefined ? ` stroke-linecap="${dash.strokeLinecap}"` : "";

    return `
    <circle
      cx="${cx}"
      cy="${cy}"
      r="${p.rCenter}"
      fill="none"
      stroke="${escapeAttribute(p.color)}"
      stroke-width="${p.strokeWidth}"${dashAttr}${capAttr}
    />`.trim();
  });

  return circles.join("\n");
}

export async function renderStarMap(element: RenderableElement, project: ProjectRow): Promise<string> {
  const svg = await projectsService.getStarMapSvgWithOverrides(project.id, "", element.config);
  const base64 = Buffer.from(svg).toString("base64");
  const svgDataUrl = `data:image/svg+xml;base64,${base64}`;

  const imagePart = `
    <image
      x="${element.x}"
      y="${element.y}"
      width="${element.width}"
      height="${element.height}"
      href="${svgDataUrl}"
      preserveAspectRatio="xMidYMid meet"
    />
  `.trim();

  const ringsPart = renderStarMapRingOverlays(element);

  return `${imagePart}\n${ringsPart}`.trim();
}
