import * as Sentry from "@sentry/nextjs";
import { ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";

import { getServerStorage } from "@/server/appwrite/client";
import { getAppwriteStorageBucket } from "@/server/appwrite/config";
import { getEnvNumber } from "@/server/config/env";
import * as creditTransactionsRepo from "@/server/db/repositories/credit-transactions";
import * as exportJobsRepo from "@/server/db/repositories/export-jobs";
import { type ExportJobRow } from "@/server/db/types";
import { AppError, NotFoundError } from "@/server/http/errors";
import { withKeyedLock } from "@/server/lib/keyed-lock";
import { createSemaphore } from "@/server/lib/semaphore";
import * as creditsService from "@/server/modules/credits/credits-service";
import { sendExportReadyEmail } from "@/server/modules/notifications/notifications-service";
import * as projectsService from "@/server/modules/projects/projects-service";
import * as usersService from "@/server/modules/users/users-service";
import { API_ERROR } from "@/shared/lib/error-codes";
import {
  calculateExportCreditCost,
  normalizePosterSizePresetId,
  projectUsesCanvasFrameNineSlice,
  projectUsesDividerCustomShape,
  projectUsesStarMapCustomFrame,
} from "@/shared/lib/export-credit-pricing";

import { assertExportableDimensions, generateArtifact } from "./artifact-generator";
import { computeProjectContentSignature } from "./content-signature";

import type { ExportFormat } from "./schemas";
import type { ProjectRow } from "./types";

export type ExportArtifact = {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
};

type ExportJobResponse = ReturnType<typeof toJobResponse>;

/**
 * Bounds how many posters rasterize at once. Rendering is CPU/memory heavy
 * (jsdom + Celestial + resvg), so runs are queued instead of piling up and
 * exhausting the container. Override with EXPORT_MAX_CONCURRENCY.
 */
const EXPORT_RENDER_CONCURRENCY = Math.max(1, Math.floor(getEnvNumber("EXPORT_MAX_CONCURRENCY", 1)));
const renderSemaphore = createSemaphore(EXPORT_RENDER_CONCURRENCY);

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

async function uploadArtifactToStorage(userId: string, jobId: string, artifact: ExportArtifact): Promise<string> {
  const storageFileId = ID.unique();

  await getServerStorage().createFile({
    bucketId: getAppwriteStorageBucket(),
    fileId: storageFileId,
    file: InputFile.fromBuffer(artifact.buffer, `${userId}/exports/${jobId}-${artifact.fileName}`),
  });

  return storageFileId;
}

async function downloadArtifactBuffer(storageFileId: string): Promise<Buffer> {
  const arrayBuffer = await getServerStorage().getFileDownload({
    bucketId: getAppwriteStorageBucket(),
    fileId: storageFileId,
  });

  return Buffer.from(arrayBuffer);
}

async function storageFileExists(storageFileId: string): Promise<boolean> {
  try {
    await getServerStorage().getFile({ bucketId: getAppwriteStorageBucket(), fileId: storageFileId });

    return true;
  } catch {
    return false;
  }
}

type RenderJobInput = {
  creditCost: number;
  format: ExportFormat;
  jobId: string;
  posterSizePresetId: string;
  project: ProjectRow;
  userEmail: string;
  userId: string;
};

async function refundExportCredits(input: RenderJobInput): Promise<void> {
  // Free re-renders (missing-artifact recovery) debit nothing, so there is nothing to refund.
  if (input.creditCost <= 0) {
    return;
  }

  try {
    // One refund per job, ever: the stuck-job reconciler may have already refunded a
    // render that outlived EXPORT_STUCK_JOB_TIMEOUT_MS (and vice versa).
    const alreadyRefunded = await creditTransactionsRepo.findByJobId(input.userId, "export_refund", input.jobId);

    if (alreadyRefunded) {
      return;
    }

    await creditsService.grantCredits(input.userId, input.creditCost, "export_refund", {
      jobId: input.jobId,
      format: input.format,
      posterSizePresetId: input.posterSizePresetId,
      creditCost: input.creditCost,
    });
  } catch (error) {
    // A failed refund silently strands the user's credits — surface it loudly
    // (a reconciler is the follow-up fix; for now make the loss visible).
    Sentry.captureException(error, {
      tags: { feature: "export", stage: "refund" },
      extra: { jobId: input.jobId, userId: input.userId, creditCost: input.creditCost },
    });
  }
}

/**
 * Runs a terminal transition for the job under its per-job lock, and only while the
 * job is still `processing`. Returns false when someone else (the stuck-job
 * reconciler) already finalized it — the caller must discard its result instead of
 * resurrecting a job whose credits were already refunded.
 */
async function finalizeJobIfProcessing(input: RenderJobInput, finalize: () => Promise<void>): Promise<boolean> {
  return withKeyedLock(`export-job:${input.jobId}`, async () => {
    const job = await exportJobsRepo.findByIdForUser(input.jobId, input.userId);

    if (job?.status !== "processing") {
      return false;
    }

    await finalize();

    return true;
  });
}

/**
 * Renders the artifact, persists it to storage, and drives the job to a terminal
 * state. Runs in the background (not awaited by the request), so it must never
 * throw — every failure path updates the job and refunds the debited credits.
 */
async function renderExportJob(input: RenderJobInput): Promise<void> {
  let artifact: ExportArtifact;

  try {
    artifact = await renderSemaphore.run(() => generateArtifact(input.project, input.format));
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Export failed";

    await finalizeJobIfProcessing(input, async () => {
      await exportJobsRepo.update(input.jobId, { status: "failed", errorMessage });
      await refundExportCredits(input);
    });

    return;
  }

  let storageFileId: string;

  try {
    storageFileId = await uploadArtifactToStorage(input.userId, input.jobId, artifact);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Failed to store export artifact";

    await finalizeJobIfProcessing(input, async () => {
      await exportJobsRepo.update(input.jobId, { status: "failed", errorMessage });
      await refundExportCredits(input);
    });

    return;
  }

  const finalized = await finalizeJobIfProcessing(input, async () => {
    await exportJobsRepo.update(input.jobId, {
      status: "completed",
      fileName: artifact.fileName,
      mimeType: artifact.mimeType,
      storageFileId,
      errorMessage: null,
    });
  });

  if (!finalized) {
    // The reconciler failed-and-refunded this job while the render was in flight —
    // drop the late artifact so a refunded job can't also serve a download.
    await getServerStorage()
      .deleteFile({ bucketId: getAppwriteStorageBucket(), fileId: storageFileId })
      .catch(() => undefined);

    return;
  }

  void sendExportReadyEmail(input.userEmail, artifact.fileName).catch(() => undefined);
}

/**
 * Last-resort cleanup when renderExportJob throws instead of finalizing: marks the
 * job failed (best-effort) and refunds. renderExportJob throwing means its own
 * failure paths never reached the refund (e.g. the terminal status write itself
 * threw after upload); the refund is idempotent per job, so this can't double-pay.
 */
async function failJobAfterUnexpectedRenderError(input: RenderJobInput, error: unknown): Promise<void> {
  await exportJobsRepo
    .update(input.jobId, {
      status: "failed",
      errorMessage: error instanceof Error ? error.message : "Export failed",
    })
    .catch(() => undefined);

  await refundExportCredits(input);
}

/** Fire-and-forget wrapper: the background render must never surface an unhandled rejection. */
function scheduleExportRender(input: RenderJobInput): void {
  void renderExportJob(input).catch((error: unknown) => {
    Sentry.captureException(error, {
      tags: { feature: "export", stage: "render" },
      extra: { jobId: input.jobId, userId: input.userId },
    });

    void failJobAfterUnexpectedRenderError(input, error);
  });
}

/**
 * Queues a background render for a project: validates, optionally debits credits,
 * and returns immediately with the `processing` job. `chargeCredits: false` is used
 * for the free re-render that recovers a lost artifact for a state the user already
 * paid for.
 */
async function startExportRender(input: {
  chargeCredits: boolean;
  contentSignature: string;
  format: ExportFormat;
  project: ProjectRow;
  userEmail: string;
  userId: string;
}): Promise<{ job: ExportJobResponse }> {
  const { chargeCredits, contentSignature, format, project, userEmail, userId } = input;

  // Fail fast on oversized posters before debiting so we never charge-then-refund
  // for a synchronous validation error the client would otherwise learn only via polling.
  assertExportableDimensions(project);

  if (chargeCredits) {
    await assertExportRateLimit(userId);
  }

  const posterSizePresetId = normalizePosterSizePresetId(project.config.posterSizePresetId);
  const usesDividerCustomShape = projectUsesDividerCustomShape(project.config.elements);
  const usesCanvasFrameNineSlice = projectUsesCanvasFrameNineSlice(project.config.elements);
  const usesStarMapCustomFrame = projectUsesStarMapCustomFrame(project.config.elements);

  const creditCost = chargeCredits
    ? calculateExportCreditCost({
        format,
        posterSizePresetId,
        usesDividerCustomShape,
        usesCanvasFrameNineSlice,
        usesStarMapCustomFrame,
      })
    : 0;

  const job = await exportJobsRepo.insert({
    userId,
    projectId: project.id,
    format,
    contentSignature,
    status: "processing",
  });

  if (chargeCredits) {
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
  }

  scheduleExportRender({
    jobId: job.id,
    userId,
    userEmail,
    project,
    format,
    creditCost,
    posterSizePresetId,
  });

  return { job: toJobResponse(job) };
}

/**
 * Entry point for an export request. Materializes the poster without charging when
 * possible:
 * - If a completed export for the current project state already exists and its file
 *   is still stored, returns it as-is (free re-download).
 * - If such an export exists but its stored file is gone (our fault), re-renders for
 *   free.
 * - Otherwise (first export, or the project changed since the last one) runs a normal
 *   paid export.
 *
 * Credits are debited synchronously here; the render runs in the background. The
 * client polls {@link getJob} and downloads via the artifact endpoint once completed.
 */
export async function createJob(
  userId: string,
  projectId: string,
  format: ExportFormat,
): Promise<{ job: ExportJobResponse; reused: boolean }> {
  const user = await usersService.findById(userId);

  if (!user) {
    throw new NotFoundError(API_ERROR.USER_NOT_FOUND);
  }

  const project = await projectsService.getOwnedProject(projectId, userId);
  // Key reuse on the poster's content signature, not the project's mtime: a completed
  // export whose signature matches the current config still reflects the current
  // poster — the user already paid for this exact state — even if a non-visual save
  // bumped `updatedAt` since. (`updatedAt` is only the legacy fallback for pre-
  // signature jobs; see findReusableCompleted.)
  const contentSignature = computeProjectContentSignature(project);
  const reusable = await exportJobsRepo.findReusableCompleted(project.id, format, contentSignature, project.updatedAt);

  if (reusable) {
    if (reusable.storageFileId && (await storageFileExists(reusable.storageFileId))) {
      // Free re-download: hand back the artifact the user already paid for.
      return { job: toJobResponse(reusable), reused: true };
    }

    // The paid artifact is gone (storage loss) — re-render at no charge.
    return {
      ...(await startExportRender({
        userId,
        userEmail: user.email,
        project,
        format,
        contentSignature,
        chargeCredits: false,
      })),
      reused: false,
    };
  }

  return {
    ...(await startExportRender({
      userId,
      userEmail: user.email,
      project,
      format,
      contentSignature,
      chargeCredits: true,
    })),
    reused: false,
  };
}

/**
 * Refunds and fails a single stuck job. Refund happens BEFORE the status flip so a
 * crash in between can't strand the job as processing-without-refund; the
 * jobId-keyed idempotency guard prevents a double refund on the next pass. Free
 * re-renders (no export_debit) refund nothing. Runs under the same per-job lock as
 * the render's terminal transition and re-checks the status inside it, so an
 * in-flight render that finishes between the stuck-jobs query and this call is not
 * clobbered (and not refunded).
 */
async function reconcileStuckJob(job: ExportJobRow): Promise<void> {
  await withKeyedLock(`export-job:${job.id}`, async () => {
    const current = await exportJobsRepo.findByIdForUser(job.id, job.userId);

    if (current?.status !== "processing") {
      return;
    }

    const debit = await creditTransactionsRepo.findByJobId(job.userId, "export_debit", job.id);

    if (debit) {
      const alreadyRefunded = await creditTransactionsRepo.findByJobId(job.userId, "export_refund", job.id);
      const amount = Math.abs(debit.amount);

      if (!alreadyRefunded && amount > 0) {
        await creditsService.grantCredits(job.userId, amount, "export_refund", {
          jobId: job.id,
          format: job.format,
          creditCost: amount,
          reconciled: true,
        });
      }
    }

    await exportJobsRepo.update(job.id, {
      status: "failed",
      errorMessage: "Export did not complete and was automatically reconciled",
    });
  });
}

let reconciling = false;

/**
 * Sweeps export jobs stranded in `processing` (process died between debit and the
 * render's refund), refunding the debited credits and marking them failed. Runs on
 * boot and periodically. Idempotent and safe to call repeatedly.
 */
export async function reconcileStuckExportJobs(): Promise<void> {
  if (reconciling) {
    return;
  }

  reconciling = true;

  try {
    const timeoutMs = Math.max(60_000, getEnvNumber("EXPORT_STUCK_JOB_TIMEOUT_MS", 10 * 60 * 1000));
    const olderThan = new Date(Date.now() - timeoutMs);
    const stuck = await exportJobsRepo.findStuckProcessing(olderThan);

    for (const job of stuck) {
      try {
        await reconcileStuckJob(job);
      } catch (error) {
        Sentry.captureException(error, {
          tags: { feature: "export", stage: "reconcile" },
          extra: { jobId: job.id, userId: job.userId },
        });
      }
    }
  } finally {
    reconciling = false;
  }
}

export async function getJob(jobId: string, userId: string): Promise<ExportJobResponse> {
  return toJobResponse(await getOwnedJob(jobId, userId));
}

/** Streams a completed job's stored artifact back to its owner (download endpoint). */
export async function getJobArtifact(jobId: string, userId: string): Promise<ExportArtifact> {
  const job = await getOwnedJob(jobId, userId);

  if (job.status === "failed") {
    throw new AppError(409, API_ERROR.EXPORT_FAILED, "Conflict");
  }

  if (job.status !== "completed" || !job.storageFileId) {
    throw new AppError(409, API_ERROR.EXPORT_FILE_NOT_READY, "Conflict");
  }

  const buffer = await downloadArtifactBuffer(job.storageFileId);

  return {
    buffer,
    fileName: job.fileName ?? `poster.${job.format === "pdf" ? "pdf" : "png"}`,
    mimeType: job.mimeType ?? "application/octet-stream",
  };
}
