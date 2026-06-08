import { ProjectElementType } from "@/server/modules/common/enums";
import {
  normalizePosterBackgroundObjectFit,
  normalizePosterBackgroundObjectPosition,
  posterBackgroundSvgPreserveAspectRatio,
} from "@/server/modules/editor/poster-background";
import * as projectsService from "@/server/modules/projects/projects-service";
import * as userImagesService from "@/server/modules/user-images/user-images-service";

import {
  clampOpacity,
  escapeAttribute,
  escapeText,
  formatDateLabel,
  getTextAnchor,
  starMapRingDashAttributes,
  stringifyConfigField,
  wrapRotation,
} from "./svg-helpers";

import type { ProjectWithElements } from "./types";
import type { ProjectElementRow } from "@/server/db/schema";

function renderImagePlaceholder(element: ProjectElementRow): string {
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

async function renderUserImage(element: ProjectElementRow, project: ProjectWithElements): Promise<string> {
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

function renderStarMapRingOverlays(element: ProjectElementRow): string {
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

async function renderStarMap(element: ProjectElementRow): Promise<string> {
  const svg = await projectsService.getStarMapSvgWithOverrides(
    element.projectId,
    "", // userId not needed for internal render
    element.config,
  );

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

function renderDate(element: ProjectElementRow): string {
  const color = escapeAttribute(stringifyConfigField(element.config.color, "#f8fafc"));
  const fontFamily = escapeAttribute(stringifyConfigField(element.config.fontFamily, "Georgia"));
  const fontSize = Number(element.config.fontSize ?? 34);
  const fontWeight = Number(element.config.fontWeight ?? 600);

  const formattedDate = formatDateLabel(
    stringifyConfigField(element.config.date, new Date().toISOString().slice(0, 10)),
    stringifyConfigField(element.config.format, "long"),
  );

  const x = element.x + element.width / 2;
  const y = element.y + fontSize;

  return `
    <text
      x="${x}"
      y="${y}"
      fill="${color}"
      font-size="${fontSize}"
      font-family="${fontFamily}"
      font-weight="${fontWeight}"
      text-anchor="middle"
    >${escapeText(formattedDate)}</text>
  `.trim();
}

function renderCanvasFrame(element: ProjectElementRow): string {
  const pw = element.width;
  const ph = element.height;
  const strokeWidth = Number(element.config.strokeWidth ?? 4);
  const inset = Number(element.config.inset ?? 0);
  const borderRadius = Number(element.config.borderRadius ?? 0);
  const color = escapeAttribute(stringifyConfigField(element.config.color, "#cbd5e1"));
  const sw = strokeWidth;
  const x = inset + sw / 2;
  const y = inset + sw / 2;
  const w = Math.max(0, pw - 2 * inset - sw);
  const h = Math.max(0, ph - 2 * inset - sw);
  const maxR = Math.max(0, Math.min(w, h) / 2);
  const rx = Math.min(borderRadius, maxR);

  return `
    <rect
      x="${x}"
      y="${y}"
      width="${w}"
      height="${h}"
      rx="${rx}"
      ry="${rx}"
      fill="none"
      stroke="${color}"
      stroke-width="${sw}"
    />
  `.trim();
}

function renderDivider(element: ProjectElementRow): string {
  const color = escapeAttribute(stringifyConfigField(element.config.color, "#000000"));
  const opacity = clampOpacity(Number(element.config.opacity ?? 100));
  const lineStyle = stringifyConfigField(element.config.lineStyle, "solid");
  const w = element.width;
  const h = element.height;
  const x = element.x;
  const y = element.y;
  const r = Math.min(w, h) / 2;

  if (lineStyle === "dashed") {
    const cy = y + h / 2;
    const x1 = x + r;
    const x2 = x + w - r;
    const dash = Math.max(4, Math.round(w * 0.08));
    const gap = Math.max(4, Math.round(dash * 0.45));

    return `
      <line
        x1="${x1}"
        y1="${cy}"
        x2="${x2}"
        y2="${cy}"
        stroke="${color}"
        stroke-width="${h}"
        stroke-linecap="round"
        stroke-dasharray="${dash} ${gap}"
        opacity="${opacity}"
      />
    `.trim();
  }

  return `
    <rect
      x="${x}"
      y="${y}"
      width="${w}"
      height="${h}"
      rx="${r}"
      ry="${r}"
      fill="${color}"
      opacity="${opacity}"
    />
  `.trim();
}

function renderCoordinates(element: ProjectElementRow): string {
  const lat = Number(element.config.lat ?? 0);
  const lon = Number(element.config.lon ?? 0);

  const lines = [
    `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}`,
    `${Math.abs(lon).toFixed(4)}° ${lon >= 0 ? "E" : "W"}`,
  ];

  const color = escapeAttribute(stringifyConfigField(element.config.color, "#e2e8f0"));
  const fontFamily = escapeAttribute(stringifyConfigField(element.config.fontFamily, "Inter"));
  const fontSize = Number(element.config.fontSize ?? 28);
  const align = stringifyConfigField(element.config.align, "center");
  const { anchor, x } = getTextAnchor(element, align);
  const initialY = element.y + fontSize;

  return `
    <text
      x="${x}"
      y="${initialY}"
      fill="${color}"
      font-size="${fontSize}"
      font-family="${fontFamily}"
      text-anchor="${anchor}"
    >
      ${lines
        .map((line, index) => `<tspan x="${x}" dy="${index === 0 ? 0 : fontSize * 1.2}">${escapeText(line)}</tspan>`)
        .join("")}
    </text>
  `.trim();
}

function renderText(element: ProjectElementRow): string {
  const text = stringifyConfigField(element.config.text, "");
  const color = escapeAttribute(stringifyConfigField(element.config.color, "#e2e8f0"));
  const fontFamily = escapeAttribute(stringifyConfigField(element.config.fontFamily, "Inter"));
  const fontSize = Number(element.config.fontSize ?? 32);
  const align = stringifyConfigField(element.config.align, "center");
  const lines = text.split("\n").slice(0, 4);
  const { anchor, x } = getTextAnchor(element, align);
  const initialY = element.y + fontSize;

  return `
    <text
      x="${x}"
      y="${initialY}"
      fill="${color}"
      font-size="${fontSize}"
      font-family="${fontFamily}"
      text-anchor="${anchor}"
    >
      ${lines
        .map((line, index) => `<tspan x="${x}" dy="${index === 0 ? 0 : fontSize * 1.2}">${escapeText(line)}</tspan>`)
        .join("")}
    </text>
  `.trim();
}

export async function renderElement(element: ProjectElementRow, project: ProjectWithElements): Promise<string> {
  switch (element.type) {
    case ProjectElementType.StarMap:
      return wrapRotation(element, await renderStarMap(element));
    case ProjectElementType.Date:
      return wrapRotation(element, renderDate(element));
    case ProjectElementType.Divider:
      return wrapRotation(element, renderDivider(element));
    case ProjectElementType.Text:
      return wrapRotation(element, renderText(element));
    case ProjectElementType.Coordinates:
      return wrapRotation(element, renderCoordinates(element));
    case ProjectElementType.CanvasFrame:
      return renderCanvasFrame(element);
    case ProjectElementType.Image:
      return wrapRotation(element, await renderUserImage(element, project));
    default:
      return "";
  }
}
