import { and, count, eq, gt } from "drizzle-orm";

import { db } from "@/server/db";
import { type ExportJobRow, exportJobs } from "@/server/db/schema";
import { AppError, BadRequestError, NotFoundError } from "@/server/http/errors";
import { EXPORT_CREDIT_COST } from "@/server/modules/billing/credits-config";
import * as creditsService from "@/server/modules/credits/credits-service";
import { sendExportReadyEmail } from "@/server/modules/notifications/notifications-service";
import * as projectsService from "@/server/modules/projects/projects-service";
import * as usersService from "@/server/modules/users/users-service";

import { generateArtifact } from "./artifact-generator";

import type { ExportFormat } from "./schemas";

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

async function assertExportRateLimit(userId: string): Promise<void> {
  const limitWindowMs = 10 * 60 * 1000;

  const [row] = await db
    .select({ c: count() })
    .from(exportJobs)
    .where(and(eq(exportJobs.userId, userId), gt(exportJobs.createdAt, new Date(Date.now() - limitWindowMs))));

  if ((row?.c ?? 0) >= 5) {
    throw new AppError(429, "Too many export requests, please try later", "Too Many Requests");
  }
}

async function getOwnedJob(jobId: string, userId: string): Promise<ExportJobRow> {
  const job = await db.query.exportJobs.findFirst({
    where: and(eq(exportJobs.id, jobId), eq(exportJobs.userId, userId)),
  });

  if (!job) {
    throw new NotFoundError("Export job not found");
  }

  return job;
}

export async function createJob(userId: string, projectId: string, format: ExportFormat) {
  const user = await usersService.findById(userId);

  if (!user) {
    throw new NotFoundError("User not found");
  }

  await assertExportRateLimit(userId);

  const project = await projectsService.getOwnedProject(projectId, userId);

  const [job] = await db
    .insert(exportJobs)
    .values({ userId, projectId: project.id, format, status: "processing" })
    .returning();

  if (job === undefined) {
    throw new AppError(500, "Failed to create export job", "Internal Server Error");
  }

  // Reserve credits up front (atomic, guards against double-spend). Refunded below
  // if artifact generation fails, so a failed export never costs the user.
  await creditsService.debitCredits(userId, EXPORT_CREDIT_COST, "export_debit", {
    jobId: job.id,
    format,
  });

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
      .where(eq(exportJobs.id, job.id))
      .returning();

    if (savedJob === undefined) {
      throw new AppError(500, "Failed to update export job", "Internal Server Error");
    }

    await sendExportReadyEmail(user.email, artifact.fileName);

    return toJobResponse(savedJob);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Export failed";

    await db
      .update(exportJobs)
      .set({ status: "failed", errorMessage, updatedAt: new Date() })
      .where(eq(exportJobs.id, job.id));

    // Generation failed — return the reserved credits to the user.
    await creditsService.grantCredits(userId, EXPORT_CREDIT_COST, "export_refund", {
      jobId: job.id,
      format,
    });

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
