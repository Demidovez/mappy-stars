import * as exportJobsRepo from "@/server/db/repositories/export-jobs";
import { type ExportJobRow } from "@/server/db/types";
import { AppError, BadRequestError, NotFoundError } from "@/server/http/errors";
import { EXPORT_CREDIT_COST } from "@/server/modules/billing/credits-config";
import * as creditsService from "@/server/modules/credits/credits-service";
import { sendExportReadyEmail } from "@/server/modules/notifications/notifications-service";
import * as projectsService from "@/server/modules/projects/projects-service";
import * as usersService from "@/server/modules/users/users-service";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { generateArtifact } from "./artifact-generator";
import { downloadExportArtifact, uploadExportArtifact } from "./export-storage";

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
  const since = new Date(Date.now() - limitWindowMs);
  const count = await exportJobsRepo.countRecentForUser(userId, since);

  if (count >= 5) {
    throw new AppError(429, API_ERROR.EXPORT_TOO_MANY_REQUESTS, "Too Many Requests");
  }
}

async function getOwnedJob(jobId: string, userId: string): Promise<ExportJobRow> {
  const job = await exportJobsRepo.findByIdForUser(jobId, userId);

  if (!job) {
    throw new NotFoundError(API_ERROR.EXPORT_JOB_NOT_FOUND);
  }

  return job;
}

export async function createJob(userId: string, projectId: string, format: ExportFormat) {
  const user = await usersService.findById(userId);

  if (!user) {
    throw new NotFoundError(API_ERROR.USER_NOT_FOUND);
  }

  if (format === "pdf" && !userHasPlusPlan(user.subscriptionTier)) {
    throw new BadRequestError(API_ERROR.EXPORT_PDF_REQUIRES_PLUS);
  }

  await assertExportRateLimit(userId);

  const project = await projectsService.getOwnedProject(projectId, userId);
  const job = await exportJobsRepo.insert({ userId, projectId: project.id, format, status: "processing" });

  try {
    await creditsService.debitCredits(userId, EXPORT_CREDIT_COST, "export_debit", {
      projectId: project.id,
      format,
      jobId: job.id,
    });
  } catch (error) {
    await exportJobsRepo.update(job.id, {
      status: "failed",
      errorMessage: error instanceof Error ? error.message : "Credit debit failed",
    });

    throw error;
  }

  try {
    const artifact = await generateArtifact(project, format);

    const storageFileId = await uploadExportArtifact({
      userId,
      jobId: job.id,
      buffer: Buffer.from(artifact.payloadBase64, "base64"),
      fileName: artifact.fileName,
      mimeType: artifact.mimeType,
    });

    const savedJob = await exportJobsRepo.update(job.id, {
      status: "completed",
      fileName: artifact.fileName,
      mimeType: artifact.mimeType,
      storageFileId,
      payloadBase64: null,
      errorMessage: null,
    });

    await sendExportReadyEmail(user.email, artifact.fileName);

    return toJobResponse(savedJob);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Export failed";

    await exportJobsRepo.update(job.id, {
      status: "failed",
      errorMessage,
    });

    await creditsService.grantCredits(userId, EXPORT_CREDIT_COST, "export_refund", {
      jobId: job.id,
      format,
    });

    throw new AppError(500, API_ERROR.EXPORT_FAILED, "Internal Server Error", { detail: errorMessage });
  }
}

export async function getJob(jobId: string, userId: string) {
  return toJobResponse(await getOwnedJob(jobId, userId));
}

export async function downloadJob(jobId: string, userId: string) {
  const job = await getOwnedJob(jobId, userId);

  if (!job.mimeType || !job.fileName) {
    throw new BadRequestError(API_ERROR.EXPORT_FILE_NOT_READY);
  }

  if (job.storageFileId) {
    return {
      buffer: await downloadExportArtifact(job.storageFileId),
      mimeType: job.mimeType,
      fileName: job.fileName,
    };
  }

  if (!job.payloadBase64) {
    throw new BadRequestError(API_ERROR.EXPORT_FILE_NOT_READY);
  }

  return {
    buffer: Buffer.from(job.payloadBase64, "base64"),
    mimeType: job.mimeType,
    fileName: job.fileName,
  };
}
