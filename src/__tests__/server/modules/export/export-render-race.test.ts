import { beforeEach, describe, expect, it, vi } from "vitest";

import { createJob } from "@/server/modules/export/export-service";

const mocks = vi.hoisted(() => ({
  // repositories
  jobInsert: vi.fn(),
  jobUpdate: vi.fn(),
  findByIdForUser: vi.fn(),
  findReusableCompleted: vi.fn(),
  countRecentForUser: vi.fn(),
  findByJobId: vi.fn(),
  // services
  findUser: vi.fn(),
  getOwnedProject: vi.fn(),
  debitCredits: vi.fn(),
  grantCredits: vi.fn(),
  // storage
  getFile: vi.fn(),
  createFile: vi.fn(),
  deleteFile: vi.fn(),
  // artifact generation
  assertExportableDimensions: vi.fn(),
  generateArtifact: vi.fn(),
}));

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("node-appwrite", () => ({ ID: { unique: () => "storage-file-1" } }));
vi.mock("node-appwrite/file", () => ({ InputFile: { fromBuffer: () => ({}) } }));

vi.mock("@/server/appwrite/client", () => ({
  getServerStorage: () => ({ getFile: mocks.getFile, createFile: mocks.createFile, deleteFile: mocks.deleteFile }),
}));
vi.mock("@/server/appwrite/config", () => ({ getAppwriteStorageBucket: () => "bucket" }));
vi.mock("@/server/config/env", () => ({ getEnvNumber: (_key: string, def: number) => def }));

vi.mock("@/server/db/repositories/export-jobs", () => ({
  insert: mocks.jobInsert,
  update: mocks.jobUpdate,
  findByIdForUser: mocks.findByIdForUser,
  findReusableCompleted: mocks.findReusableCompleted,
  countRecentForUser: mocks.countRecentForUser,
}));
vi.mock("@/server/db/repositories/credit-transactions", () => ({ findByJobId: mocks.findByJobId }));

vi.mock("@/server/modules/credits/credits-service", () => ({
  debitCredits: mocks.debitCredits,
  grantCredits: mocks.grantCredits,
}));
vi.mock("@/server/modules/notifications/notifications-service", () => ({
  sendExportReadyEmail: vi.fn(() => Promise.resolve()),
}));
vi.mock("@/server/modules/projects/projects-service", () => ({ getOwnedProject: mocks.getOwnedProject }));
vi.mock("@/server/modules/users/users-service", () => ({ findById: mocks.findUser }));

vi.mock("@/server/modules/export/artifact-generator", () => ({
  assertExportableDimensions: mocks.assertExportableDimensions,
  generateArtifact: mocks.generateArtifact,
}));

vi.mock("@/shared/lib/export-credit-pricing", () => ({
  calculateExportCreditCost: () => 4,
  normalizePosterSizePresetId: () => "a4-portrait",
  projectUsesDividerCustomShape: () => false,
  projectUsesCanvasFrameNineSlice: () => false,
  projectUsesStarMapCustomFrame: () => false,
}));

const PROJECT = { id: "proj1", updatedAt: "2026-01-01T00:00:00.000Z", config: {} };
const PROCESSING_JOB = { id: "job1", userId: "u1", projectId: "proj1", format: "png", status: "processing" };

async function flushBackgroundRender(): Promise<void> {
  await vi.waitFor(() => expect(mocks.findByIdForUser).toHaveBeenCalled());
  // Let the finalize/refund/cleanup chain after the status re-read settle.
  await new Promise((resolve) => setTimeout(resolve, 0));
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.findUser.mockResolvedValue({ id: "u1", email: "u@example.com" });
  mocks.getOwnedProject.mockResolvedValue(PROJECT);
  mocks.findReusableCompleted.mockResolvedValue(null);
  mocks.countRecentForUser.mockResolvedValue(0);
  mocks.jobInsert.mockResolvedValue(PROCESSING_JOB);
  mocks.jobUpdate.mockResolvedValue(PROCESSING_JOB);
  mocks.findByIdForUser.mockResolvedValue(PROCESSING_JOB);
  mocks.findByJobId.mockResolvedValue(null);
  mocks.debitCredits.mockResolvedValue(96);
  mocks.grantCredits.mockResolvedValue(100);
  mocks.generateArtifact.mockResolvedValue({ buffer: Buffer.from("x"), fileName: "poster.png", mimeType: "image/png" });
  mocks.createFile.mockResolvedValue({});
  mocks.deleteFile.mockResolvedValue({});
});

describe("render vs stuck-job reconciler race", () => {
  it("refunds a failed render exactly once when no refund exists yet", async () => {
    mocks.generateArtifact.mockRejectedValue(new Error("render blew up"));

    await createJob("u1", "proj1", "png");
    await flushBackgroundRender();

    expect(mocks.jobUpdate).toHaveBeenCalledWith("job1", expect.objectContaining({ status: "failed" }));
    expect(mocks.grantCredits).toHaveBeenCalledTimes(1);
    expect(mocks.grantCredits).toHaveBeenCalledWith(
      "u1",
      4,
      "export_refund",
      expect.objectContaining({ jobId: "job1" }),
    );
  });

  it("does not refund a failed render again when the reconciler already refunded the job", async () => {
    mocks.generateArtifact.mockRejectedValue(new Error("render blew up"));
    mocks.findByJobId.mockImplementation((_userId: string, reason: string) =>
      Promise.resolve(reason === "export_refund" ? { amount: 4 } : null),
    );

    await createJob("u1", "proj1", "png");
    await flushBackgroundRender();

    expect(mocks.grantCredits).not.toHaveBeenCalled();
  });

  it("leaves a job already finalized by the reconciler untouched when the render fails late", async () => {
    mocks.generateArtifact.mockRejectedValue(new Error("render blew up"));
    mocks.findByIdForUser.mockResolvedValue({ ...PROCESSING_JOB, status: "failed" });

    await createJob("u1", "proj1", "png");
    await flushBackgroundRender();

    expect(mocks.jobUpdate).not.toHaveBeenCalled();
    expect(mocks.grantCredits).not.toHaveBeenCalled();
  });

  it("drops the late artifact instead of resurrecting a job the reconciler already refunded", async () => {
    mocks.findByIdForUser.mockResolvedValue({ ...PROCESSING_JOB, status: "failed" });

    await createJob("u1", "proj1", "png");
    await vi.waitFor(() => expect(mocks.deleteFile).toHaveBeenCalled());

    expect(mocks.deleteFile).toHaveBeenCalledWith({ bucketId: "bucket", fileId: "storage-file-1" });
    expect(mocks.jobUpdate).not.toHaveBeenCalledWith("job1", expect.objectContaining({ status: "completed" }));
  });

  it("completes normally while the job is still processing", async () => {
    await createJob("u1", "proj1", "png");
    await vi.waitFor(() =>
      expect(mocks.jobUpdate).toHaveBeenCalledWith(
        "job1",
        expect.objectContaining({ status: "completed", storageFileId: "storage-file-1" }),
      ),
    );

    expect(mocks.deleteFile).not.toHaveBeenCalled();
    expect(mocks.grantCredits).not.toHaveBeenCalled();
  });

  it("refunds via the fire-and-forget catch when the terminal status write itself throws", async () => {
    // Simulates the narrow credit-loss path: artifact uploaded, then the
    // completed-update throws → scheduleExportRender's catch must still refund.
    mocks.jobUpdate.mockRejectedValue(new Error("db write failed"));

    await createJob("u1", "proj1", "png");
    await vi.waitFor(() => expect(mocks.grantCredits).toHaveBeenCalledTimes(1));

    expect(mocks.grantCredits).toHaveBeenCalledWith(
      "u1",
      4,
      "export_refund",
      expect.objectContaining({ jobId: "job1" }),
    );
  });
});
