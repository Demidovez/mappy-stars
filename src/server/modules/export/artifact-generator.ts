import { Resvg } from "@resvg/resvg-js";
import { PDFDocument } from "pdf-lib";

import { getEnvNumber } from "@/server/config/env";
import { BadRequestError } from "@/server/http/errors";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { renderProjectSvg } from "./project-renderer";
import { slugify } from "./svg-helpers";

import type { ExportFormat } from "./schemas";
import type { ProjectWithElements } from "./types";

export async function generateArtifact(project: ProjectWithElements, format: ExportFormat) {
  const maxWidth = getEnvNumber("EXPORT_MAX_WIDTH", 100000);
  const maxHeight = getEnvNumber("EXPORT_MAX_HEIGHT", 100000);

  if (project.posterWidth > maxWidth || project.posterHeight > maxHeight) {
    throw new BadRequestError(API_ERROR.EXPORT_DIMENSIONS_EXCEEDED);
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
