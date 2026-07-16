import { beforeEach, describe, expect, it, vi } from "vitest";

import { NotFoundError } from "@/server/http/errors";
import { createJob } from "@/server/modules/export/export-service";

const mocks = vi.hoisted(() => ({
  // repositories
  jobInsert: vi.fn(),
  jobUpdate: vi.fn(),
  findReusableCompleted: vi.fn(),
  countRecentForUser: vi.fn(),
  // services
  findUser: vi.fn(),
  getOwnedProject: vi.fn(),
  debitCredits: vi.fn(),
  grantCredits: vi.fn(),
  // storage
  getFile: vi.fn(),
  createFile: vi.fn(),
  // artifact generation
  assertExportableDimensions: vi.fn(),
  generateArtifact: vi.fn(),
  // pricing
  calculateExportCreditCost: vi.fn(),
}));

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("node-appwrite", () => ({ ID: { unique: () => "storage-file-1" } }));
vi.mock("node-appwrite/file", () => ({ InputFile: { fromBuffer: () => ({}) } }));

vi.mock("@/server/appwrite/client", () => ({
  getServerStorage: () => ({ getFile: mocks.getFile, createFile: mocks.createFile }),
}));
vi.mock("@/server/appwrite/config", () => ({ getAppwriteStorageBucket: () => "bucket" }));
vi.mock("@/server/config/env", () => ({ getEnvNumber: (_key: string, def: number) => def }));

vi.mock("@/server/db/repositories/export-jobs", () => ({
  insert: mocks.jobInsert,
  update: mocks.jobUpdate,
  findReusableCompleted: mocks.findReusableCompleted,
  countRecentForUser: mocks.countRecentForUser,
  findByIdForUser: vi.fn(),
  findStuckProcessing: vi.fn(),
}));
vi.mock("@/server/db/repositories/credit-transactions", () => ({ findByJobId: vi.fn() }));

vi.mock("@/server/modules/credits/credits-service", () => ({
  debitCredits: mocks.debitCredits,
  grantCredits: mocks.grantCredits,
}));
vi.mock("@/server/modules/notifications/notifications-service", () => ({ sendExportReadyEmail: vi.fn() }));
vi.mock("@/server/modules/projects/projects-service", () => ({ getOwnedProject: mocks.getOwnedProject }));
vi.mock("@/server/modules/users/users-service", () => ({ findById: mocks.findUser }));

vi.mock("@/server/modules/export/artifact-generator", () => ({
  assertExportableDimensions: mocks.assertExportableDimensions,
  generateArtifact: mocks.generateArtifact,
}));

vi.mock("@/shared/lib/export-credit-pricing", () => ({
  calculateExportCreditCost: mocks.calculateExportCreditCost,
  normalizePosterSizePresetId: () => "a4-portrait",
  projectUsesDividerCustomShape: () => false,
  projectUsesCanvasFrameNineSlice: () => false,
  projectUsesStarMapCustomFrame: () => false,
}));

const PROJECT = { id: "proj1", updatedAt: "2026-01-01T00:00:00.000Z", config: {} };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.findUser.mockResolvedValue({ id: "u1", email: "u@example.com" });
  mocks.getOwnedProject.mockResolvedValue(PROJECT);
  mocks.countRecentForUser.mockResolvedValue(0);
  mocks.calculateExportCreditCost.mockReturnValue(4);
  mocks.jobInsert.mockResolvedValue({ id: "job1", projectId: "proj1", format: "png", status: "processing" });
  mocks.jobUpdate.mockResolvedValue({});
  mocks.generateArtifact.mockResolvedValue({ buffer: Buffer.from("x"), fileName: "poster.png", mimeType: "image/png" });
  mocks.createFile.mockResolvedValue({});
  mocks.debitCredits.mockResolvedValue(96);
});

describe("createJob — reuse and charging decisions", () => {
  it("returns the stored artifact for free when a reusable export exists and its file is present", async () => {
    mocks.findReusableCompleted.mockResolvedValue({
      id: "old-job",
      projectId: "proj1",
      format: "png",
      status: "completed",
      storageFileId: "file-abc",
    });
    mocks.getFile.mockResolvedValue({}); // file still exists

    const { job, reused } = await createJob("u1", "proj1", "png");

    expect(job.id).toBe("old-job");
    expect(reused).toBe(true);
    expect(mocks.debitCredits).not.toHaveBeenCalled();
    expect(mocks.jobInsert).not.toHaveBeenCalled();
  });

  it("re-renders for free (no debit) when the reusable export's stored file is gone", async () => {
    mocks.findReusableCompleted.mockResolvedValue({
      id: "old-job",
      projectId: "proj1",
      format: "png",
      status: "completed",
      storageFileId: "file-missing",
    });
    mocks.getFile.mockRejectedValue(new Error("404 not found"));

    const { job, reused } = await createJob("u1", "proj1", "png");

    expect(job.status).toBe("processing");
    expect(reused).toBe(false);
    expect(mocks.jobInsert).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "u1", projectId: "proj1", format: "png", status: "processing" }),
    );
    expect(mocks.debitCredits).not.toHaveBeenCalled();
  });

  it("debits credits for a first/paid export", async () => {
    mocks.findReusableCompleted.mockResolvedValue(null);

    const { job, reused } = await createJob("u1", "proj1", "png");

    expect(job.status).toBe("processing");
    expect(reused).toBe(false);
    expect(mocks.debitCredits).toHaveBeenCalledWith(
      "u1",
      4,
      "export_debit",
      expect.objectContaining({ projectId: "proj1", jobId: "job1", format: "png", creditCost: 4 }),
    );
  });

  it("fails the job and propagates when the debit is rejected (no stranded processing job)", async () => {
    mocks.findReusableCompleted.mockResolvedValue(null);
    mocks.debitCredits.mockRejectedValue(new Error("insufficient"));

    await expect(createJob("u1", "proj1", "png")).rejects.toThrow("insufficient");
    expect(mocks.jobUpdate).toHaveBeenCalledWith("job1", expect.objectContaining({ status: "failed" }));
  });

  it("keys reuse and stamps the job on the project's content signature (not its mtime)", async () => {
    mocks.findReusableCompleted.mockResolvedValue(null);

    await createJob("u1", "proj1", "png");

    const signature = mocks.findReusableCompleted.mock.calls[0]?.[2] as string;

    expect(signature).toMatch(/^[0-9a-f]{64}$/);
    // The same signature is persisted on the new job so a later export can match it.
    expect(mocks.jobInsert).toHaveBeenCalledWith(expect.objectContaining({ contentSignature: signature }));
  });

  it("throws before any project lookup when the user does not exist", async () => {
    mocks.findUser.mockResolvedValue(null);

    await expect(createJob("u1", "proj1", "png")).rejects.toBeInstanceOf(NotFoundError);
    expect(mocks.getOwnedProject).not.toHaveBeenCalled();
  });
});
