import * as exportJobsRepo from "@/server/db/repositories/export-jobs";
import { type ExportJobRow } from "@/server/db/types";
import { AppError, NotFoundError } from "@/server/http/errors";
import * as creditsService from "@/server/modules/credits/credits-service";
import { sendExportReadyEmail } from "@/server/modules/notifications/notifications-service";
import * as projectsService from "@/server/modules/projects/projects-service";
import * as usersService from "@/server/modules/users/users-service";
import {
  calculateExportCreditCost,
  normalizePosterSizePresetId,
  projectUsesDividerCustomShape,
} from "@/shared/lib/export-credit-pricing";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { generateArtifact } from "./artifact-generator";

import type { ExportFormat } from "./schemas";

export type ExportArtifact = {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
};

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

export async function createJob(
  userId: string,
  projectId: string,
  format: ExportFormat,
): Promise<{ artifact: ExportArtifact; job: ReturnType<typeof toJobResponse> }> {
  const user = await usersService.findById(userId);

  if (!user) {
    throw new NotFoundError(API_ERROR.USER_NOT_FOUND);
  }

  await assertExportRateLimit(userId);

  const project = await projectsService.getOwnedProject(projectId, userId);
  const posterSizePresetId = normalizePosterSizePresetId(project.config.posterSizePresetId);
  const usesDividerCustomShape = projectUsesDividerCustomShape(project.config.elements);
  const creditCost = calculateExportCreditCost({ format, posterSizePresetId, usesDividerCustomShape });
  const job = await exportJobsRepo.insert({ userId, projectId: project.id, format, status: "processing" });

  try {
    await creditsService.debitCredits(userId, creditCost, "export_debit", {
      projectId: project.id,
      format,
      jobId: job.id,
      posterSizePresetId,
      creditCost,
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

    const savedJob = await exportJobsRepo.update(job.id, {
      status: "completed",
      fileName: artifact.fileName,
      mimeType: artifact.mimeType,
      storageFileId: null,
      payloadBase64: null,
      errorMessage: null,
    });

    await sendExportReadyEmail(user.email, artifact.fileName);

    return {
      job: toJobResponse(savedJob),
      artifact: {
        buffer: artifact.buffer,
        fileName: artifact.fileName,
        mimeType: artifact.mimeType,
      },
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Export failed";

    await exportJobsRepo.update(job.id, {
      status: "failed",
      errorMessage,
    });

    await creditsService.grantCredits(userId, creditCost, "export_refund", {
      jobId: job.id,
      format,
      posterSizePresetId,
      creditCost,
    });

    throw new AppError(500, API_ERROR.EXPORT_FAILED, "Internal Server Error", { detail: errorMessage });
  }
}

export async function getJob(jobId: string, userId: string) {
  return toJobResponse(await getOwnedJob(jobId, userId));
}
