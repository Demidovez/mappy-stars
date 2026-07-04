import { beforeEach, describe, expect, it, vi } from "vitest";

import { reconcileStuckExportJobs } from "@/server/modules/export/export-service";

const mocks = vi.hoisted(() => ({
  findStuckProcessing: vi.fn(),
  findByIdForUser: vi.fn(),
  updateJob: vi.fn(),
  findByJobId: vi.fn(),
  grantCredits: vi.fn(),
}));

vi.mock("@/server/db/repositories/export-jobs", () => ({
  findStuckProcessing: mocks.findStuckProcessing,
  findByIdForUser: mocks.findByIdForUser,
  update: mocks.updateJob,
}));

vi.mock("@/server/db/repositories/credit-transactions", () => ({
  findByJobId: mocks.findByJobId,
}));

vi.mock("@/server/modules/credits/credits-service", () => ({
  grantCredits: mocks.grantCredits,
}));

const STUCK_JOB = { id: "job-1", userId: "user-1", format: "pdf", status: "processing" };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.findStuckProcessing.mockResolvedValue([STUCK_JOB]);
  mocks.findByIdForUser.mockResolvedValue(STUCK_JOB);
  mocks.updateJob.mockResolvedValue(STUCK_JOB);
  mocks.grantCredits.mockResolvedValue(0);
});

describe("reconcileStuckExportJobs", () => {
  it("refunds a debited stuck job and marks it failed", async () => {
    mocks.findByJobId.mockImplementation((_userId: string, reason: string) =>
      Promise.resolve(reason === "export_debit" ? { amount: -30 } : null),
    );

    await reconcileStuckExportJobs();

    expect(mocks.grantCredits).toHaveBeenCalledTimes(1);
    expect(mocks.grantCredits).toHaveBeenCalledWith(
      "user-1",
      30,
      "export_refund",
      expect.objectContaining({ jobId: "job-1", reconciled: true }),
    );
    expect(mocks.updateJob).toHaveBeenCalledWith("job-1", expect.objectContaining({ status: "failed" }));
  });

  it("does not refund again when a refund already exists (idempotent)", async () => {
    mocks.findByJobId.mockImplementation((_userId: string, reason: string) =>
      Promise.resolve(reason === "export_debit" ? { amount: -30 } : { amount: 30 }),
    );

    await reconcileStuckExportJobs();

    expect(mocks.grantCredits).not.toHaveBeenCalled();
    expect(mocks.updateJob).toHaveBeenCalledWith("job-1", expect.objectContaining({ status: "failed" }));
  });

  it("does not refund a free re-render that was never debited", async () => {
    mocks.findByJobId.mockResolvedValue(null);

    await reconcileStuckExportJobs();

    expect(mocks.grantCredits).not.toHaveBeenCalled();
    expect(mocks.updateJob).toHaveBeenCalledWith("job-1", expect.objectContaining({ status: "failed" }));
  });

  it("skips a job that reached a terminal state between the sweep query and the lock", async () => {
    mocks.findByIdForUser.mockResolvedValue({ ...STUCK_JOB, status: "completed" });
    mocks.findByJobId.mockImplementation((_userId: string, reason: string) =>
      Promise.resolve(reason === "export_debit" ? { amount: -30 } : null),
    );

    await reconcileStuckExportJobs();

    expect(mocks.grantCredits).not.toHaveBeenCalled();
    expect(mocks.updateJob).not.toHaveBeenCalled();
  });
});
