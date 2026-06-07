import { Resvg } from "@resvg/resvg-js";
import { and, count, eq, gt } from "drizzle-orm";
import { PDFDocument } from "pdf-lib";

import { getEnvNumber } from "@/server/config/env";
import { db } from "@/server/db";
import {
  exportJobs,
  type ExportJobRow,
  type ProjectElementRow,
  type ProjectRow,
} from "@/server/db/schema";
import {
  AppError,
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "@/server/http/errors";
import {
  ProjectElementType,
  SubscriptionTier,
} from "@/server/modules/common/enums";
import {
  normalizePosterBackgroundObjectFit,
  normalizePosterBackgroundObjectPosition,
  posterBackgroundSvgPreserveAspectRatio,
} from "@/server/modules/editor/poster-background";
import { sendExportReadyEmail } from "@/server/modules/notifications/notifications-service";
import * as projectsService from "@/server/modules/projects/projects-service";
import * as userImagesService from "@/server/modules/user-images/user-images-service";
import * as usersService from "@/server/modules/users/users-service";

import type { ExportFormat } from "./schemas";

type ProjectWithElements = ProjectRow & { elements: ProjectElementRow[] };

function toJobResponse(job: ExportJobRow) {
  return {
    id: job.id,
    projectId: job.projectId,
    format: job.format,
    status: job.status,
    fileName: job.fileName,
    mimeType: job.mimeType,
    errorMessage: job.errorMessage,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}

function escapeText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttribute(value: string): string {
  return escapeText(value).replace(/"/g, "&quot;");
}

function stringifyConfigField(value: unknown, fallback: string): string {
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value);
  }

  return fallback;
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "poster"
  );
}

function clampOpacity(value: number): number {
  if (!Number.isFinite(value)) {
    return 1;
  }

  const t = Math.min(100, Math.max(0, value)) / 100;

  return Math.round(t * 1000) / 1000;
}

function getTextAnchor(
  element: ProjectElementRow,
  align: string,
): { anchor: "start" | "middle" | "end"; x: number } {
  if (align === "left") {
    return { anchor: "start", x: element.x };
  }

  if (align === "right") {
    return { anchor: "end", x: element.x + element.width };
  }

  return { anchor: "middle", x: element.x + element.width / 2 };
}

function wrapRotation(element: ProjectElementRow, content: string): string {
  if (!element.rotation) {
    return content;
  }

  const cx = element.x + element.width / 2;
  const cy = element.y + element.height / 2;

  return `<g transform="rotate(${element.rotation} ${cx} ${cy})">${content}</g>`;
}

function formatDateLabel(rawDate: string, format: string): string {
  const date = new Date(rawDate);

  if (Number.isNaN(date.getTime())) {
    return rawDate;
  }

  if (format === "numeric") {
    return new Intl.DateTimeFormat("en-US").format(date);
  }

  if (format === "short") {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  }

  return new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(date);
}

function starMapRingDashAttributes(
  lineStyle: "solid" | "dashed" | "dotted",
  strokeWidth: number,
): { strokeDasharray?: string; strokeLinecap?: "round" | "butt" } {
  const sw = Math.max(0.5, strokeWidth);

  if (lineStyle === "dashed") {
    return { strokeDasharray: `${3 * sw} ${2 * sw}`, strokeLinecap: "butt" };
  }

  if (lineStyle === "dotted") {
    return { strokeDasharray: `0 ${2 * sw}`, strokeLinecap: "round" };
  }

  return {};
}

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

async function renderUserImage(
  element: ProjectElementRow,
  project: ProjectWithElements,
): Promise<string> {
  const cfg = element.config;

  const userImageId =
    typeof cfg.userImageId === "string" ? cfg.userImageId.trim() : "";

  const objectFit = normalizePosterBackgroundObjectFit(cfg.objectFit);

  const objectPosition = normalizePosterBackgroundObjectPosition(
    cfg.objectPosition,
  );

  const preserveAspectRatio = posterBackgroundSvgPreserveAspectRatio(
    objectFit,
    objectPosition,
  );

  const ownerId = project.ownerId;

  if (!ownerId || !userImageId) {
    return renderImagePlaceholder(element);
  }

  const loaded = await userImagesService.readFileBufferForOwner(
    ownerId,
    userImageId,
  );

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
    inset: number;
    strokeWidth: number;
    color: string;
    lineStyle: "solid" | "dashed" | "dotted";
    rCenter: number;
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

    const strokeWidth =
      Number.isFinite(swNum) && swNum >= 0 ? Math.min(swNum, 256) : 2;

    const colorRaw = typeof row.color === "string" ? row.color : "#cbd5e1";
    const hex6or8 = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
    const color = hex6or8.test(colorRaw) ? colorRaw : "#cbd5e1";
    const ls = row.lineStyle;

    const lineStyle =
      ls === "dashed" || ls === "dotted" || ls === "solid" ? ls : "solid";

    const rCenter = Math.max(0, R0 - inset - strokeWidth / 2);

    parsed.push({ inset, strokeWidth, color, lineStyle, rCenter });
  }

  parsed.sort((a, b) => b.rCenter - a.rCenter);

  const circles = parsed.map((p) => {
    const dash = starMapRingDashAttributes(p.lineStyle, p.strokeWidth);

    const dashAttr =
      dash.strokeDasharray !== undefined
        ? ` stroke-dasharray="${escapeAttribute(dash.strokeDasharray)}"`
        : "";

    const capAttr =
      dash.strokeLinecap !== undefined
        ? ` stroke-linecap="${dash.strokeLinecap}"`
        : "";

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
  const color = escapeAttribute(
    stringifyConfigField(element.config.color, "#f8fafc"),
  );

  const fontFamily = escapeAttribute(
    stringifyConfigField(element.config.fontFamily, "Georgia"),
  );

  const fontSize = Number(element.config.fontSize ?? 34);
  const fontWeight = Number(element.config.fontWeight ?? 600);

  const formattedDate = formatDateLabel(
    stringifyConfigField(
      element.config.date,
      new Date().toISOString().slice(0, 10),
    ),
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

  const color = escapeAttribute(
    stringifyConfigField(element.config.color, "#cbd5e1"),
  );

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
  const color = escapeAttribute(
    stringifyConfigField(element.config.color, "#000000"),
  );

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

  const color = escapeAttribute(
    stringifyConfigField(element.config.color, "#e2e8f0"),
  );

  const fontFamily = escapeAttribute(
    stringifyConfigField(element.config.fontFamily, "Inter"),
  );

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
        .map(
          (line, index) =>
            `<tspan x="${x}" dy="${index === 0 ? 0 : fontSize * 1.2}">${escapeText(line)}</tspan>`,
        )
        .join("")}
    </text>
  `.trim();
}

function renderText(element: ProjectElementRow): string {
  const text = stringifyConfigField(element.config.text, "");

  const color = escapeAttribute(
    stringifyConfigField(element.config.color, "#e2e8f0"),
  );

  const fontFamily = escapeAttribute(
    stringifyConfigField(element.config.fontFamily, "Inter"),
  );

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
        .map(
          (line, index) =>
            `<tspan x="${x}" dy="${index === 0 ? 0 : fontSize * 1.2}">${escapeText(line)}</tspan>`,
        )
        .join("")}
    </text>
  `.trim();
}

async function renderElement(
  element: ProjectElementRow,
  project: ProjectWithElements,
): Promise<string> {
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

async function renderPosterBackgroundLayer(
  project: ProjectWithElements,
): Promise<string> {
  if (project.posterBackgroundImageVisible === false) {
    return "";
  }

  const rawId = project.posterBackgroundUserImageId;
  const userImageId = typeof rawId === "string" ? rawId.trim() : "";
  const ownerId = project.ownerId;

  if (!ownerId || !userImageId) {
    return "";
  }

  const loaded = await userImagesService.readFileBufferForOwner(
    ownerId,
    userImageId,
  );

  if (!loaded) {
    return "";
  }

  const fit = normalizePosterBackgroundObjectFit(
    project.posterBackgroundObjectFit,
  );

  const position = normalizePosterBackgroundObjectPosition(
    project.posterBackgroundObjectPosition,
  );

  const preserveAspectRatio = posterBackgroundSvgPreserveAspectRatio(
    fit,
    position,
  );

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

async function renderProjectSvg(project: ProjectWithElements): Promise<string> {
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

async function generateArtifact(
  project: ProjectWithElements,
  format: ExportFormat,
) {
  const maxWidth = getEnvNumber("EXPORT_MAX_WIDTH", 100000);
  const maxHeight = getEnvNumber("EXPORT_MAX_HEIGHT", 100000);

  if (project.posterWidth > maxWidth || project.posterHeight > maxHeight) {
    throw new BadRequestError("Poster dimensions exceed export limits");
  }

  const svg = await renderProjectSvg(project);
  const pngBuffer = Buffer.from(new Resvg(svg).render().asPng());

  if (format === "png") {
    return {
      mimeType: "image/png",
      fileName: `${slugify(project.name)}.png`,
      payloadBase64: pngBuffer.toString("base64"),
    };
  }

  const pdfDocument = await PDFDocument.create();
  const page = pdfDocument.addPage([project.posterWidth, project.posterHeight]);
  const image = await pdfDocument.embedPng(pngBuffer);

  page.drawImage(image, {
    x: 0,
    y: 0,
    width: project.posterWidth,
    height: project.posterHeight,
  });

  const pdfBuffer = Buffer.from(await pdfDocument.save());

  return {
    mimeType: "application/pdf",
    fileName: `${slugify(project.name)}.pdf`,
    payloadBase64: pdfBuffer.toString("base64"),
  };
}

async function assertExportRateLimit(userId: string): Promise<void> {
  const limitWindowMs = 10 * 60 * 1000;

  const [row] = await db
    .select({ c: count() })
    .from(exportJobs)
    .where(
      and(
        eq(exportJobs.userId, userId),
        gt(exportJobs.createdAt, new Date(Date.now() - limitWindowMs)),
      ),
    );

  if ((row?.c ?? 0) >= 5) {
    throw new AppError(
      429,
      "Too many export requests, please try later",
      "Too Many Requests",
    );
  }
}

async function getOwnedJob(
  jobId: string,
  userId: string,
): Promise<ExportJobRow> {
  const job = await db.query.exportJobs.findFirst({
    where: and(eq(exportJobs.id, jobId), eq(exportJobs.userId, userId)),
  });

  if (!job) {
    throw new NotFoundError("Export job not found");
  }

  return job;
}

export async function createJob(
  userId: string,
  projectId: string,
  format: ExportFormat,
) {
  const user = await usersService.findById(userId);

  if (!user) {
    throw new NotFoundError("User not found");
  }

  if (user.subscriptionTier !== SubscriptionTier.Pro) {
    throw new ForbiddenError("Export is available only for Pro users");
  }

  await assertExportRateLimit(userId);

  const project = await projectsService.getOwnedProject(projectId, userId);

  const [job] = await db
    .insert(exportJobs)
    .values({ userId, projectId: project.id, format, status: "processing" })
    .returning();

  try {
    const artifact = await generateArtifact(project, format);

    const [savedJob] = await db
      .update(exportJobs)
      .set({
        status: "completed",
        fileName: artifact.fileName,
        mimeType: artifact.mimeType,
        payloadBase64: artifact.payloadBase64,
        errorMessage: null,
        updatedAt: new Date(),
      })
      .where(eq(exportJobs.id, job!.id))
      .returning();

    await sendExportReadyEmail(user.email, artifact.fileName);

    return toJobResponse(savedJob!);
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Export failed";

    await db
      .update(exportJobs)
      .set({ status: "failed", errorMessage, updatedAt: new Date() })
      .where(eq(exportJobs.id, job!.id));
    throw new AppError(500, errorMessage, "Internal Server Error");
  }
}

export async function getJob(jobId: string, userId: string) {
  return toJobResponse(await getOwnedJob(jobId, userId));
}

export async function downloadJob(jobId: string, userId: string) {
  const job = await getOwnedJob(jobId, userId);

  if (!job.payloadBase64 || !job.mimeType || !job.fileName) {
    throw new BadRequestError("Export file is not ready");
  }

  return {
    buffer: Buffer.from(job.payloadBase64, "base64"),
    mimeType: job.mimeType,
    fileName: job.fileName,
  };
}
