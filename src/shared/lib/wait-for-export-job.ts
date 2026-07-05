import { ApiRequestError } from "@/shared/api/http-error";

import type { ExportJob } from "@/shared/api/types";

const EXPORT_POLL_INTERVAL_MS = 1200;
const EXPORT_POLL_TIMEOUT_MS = 180_000;

type WaitForExportJobReadyOptions = {
  jobId: string;
  fetchJob: (jobId: string) => Promise<ExportJob>;
};

/** Polls export job status until completed, failed, or timed out. */
export async function waitForExportJobReady({ fetchJob, jobId }: WaitForExportJobReadyOptions): Promise<ExportJob> {
  const deadline = Date.now() + EXPORT_POLL_TIMEOUT_MS;

  for (;;) {
    const job = await fetchJob(jobId);

    if (job.status === "completed") {
      return job;
    }

    if (job.status === "failed") {
      throw new ApiRequestError(job.errorMessage ?? "Export failed", 500, job);
    }

    if (Date.now() > deadline) {
      throw new ApiRequestError("Export timed out", 504, job);
    }

    await new Promise((resolve) => setTimeout(resolve, EXPORT_POLL_INTERVAL_MS));
  }
}
