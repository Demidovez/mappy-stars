import { Resvg } from "@resvg/resvg-js";
import { PDFDocument } from "pdf-lib";

import { getEnvNumber } from "@/server/config/env";
import { BadRequestError } from "@/server/http/errors";
import { API_ERROR } from "@/shared/lib/error-codes";
import { POSTER_MAX_EDGE_PX } from "@/shared/lib/poster-print";

import { renderProjectSvg } from "./project-renderer";
import { slugify } from "./svg-helpers";

import type { ExportFormat } from "./schemas";
import type { ProjectRow } from "./types";

/**
 * Hard ceiling on the rasterized pixel area (width × height). resvg allocates a
 * full RGBA pixmap (~4 bytes/px), so area — not just per-edge size — governs peak
 * memory. ISO A0 @ 300 DPI ≈ 140M px, so this leaves headroom while blocking an
 * OOM-scale render (a 16000² poster would be 256M px ≈ 1 GB before overhead).
 */
const DEFAULT_EXPORT_MAX_AREA_PX = 200_000_000;

/**
 * Rejects posters whose dimensions exceed the export limits. Called both up front
 * (before crediting/queuing a job) and again inside {@link generateArtifact} so an
 * oversized poster never reaches the rasterizer. Bounds both per-edge size and
 * total pixel area to keep a single render within safe memory.
 */
export function assertExportableDimensions(project: ProjectRow): void {
  const maxWidth = getEnvNumber("EXPORT_MAX_WIDTH", POSTER_MAX_EDGE_PX);
  const maxHeight = getEnvNumber("EXPORT_MAX_HEIGHT", POSTER_MAX_EDGE_PX);
  const maxAreaPx = getEnvNumber("EXPORT_MAX_AREA_PX", DEFAULT_EXPORT_MAX_AREA_PX);
  const { width, height } = project.config;

  if (width > maxWidth || height > maxHeight || width * height > maxAreaPx) {
    throw new BadRequestError(API_ERROR.EXPORT_DIMENSIONS_EXCEEDED);
  }
}

export async function generateArtifact(project: ProjectRow, format: ExportFormat) {
  assertExportableDimensions(project);

  const { width, height } = project.config;
  const svg = await renderProjectSvg(project);
  const pngBuffer = Buffer.from(new Resvg(svg).render().asPng());

  if (format === "png") {
    return {
      buffer: pngBuffer,
      mimeType: "image/png",
      fileName: `${slugify(project.name)}.png`,
    };
  }

  const pdfDocument = await PDFDocument.create();
  const page = pdfDocument.addPage([width, height]);
  const image = await pdfDocument.embedPng(pngBuffer);

  page.drawImage(image, {
    x: 0,
    y: 0,
    width,
    height,
  });

  const pdfBuffer = Buffer.from(await pdfDocument.save());

  return {
    buffer: pdfBuffer,
    mimeType: "application/pdf",
    fileName: `${slugify(project.name)}.pdf`,
  };
}
