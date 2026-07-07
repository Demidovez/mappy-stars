import { beforeEach, describe, expect, it, vi } from "vitest";

import { findReusableCompleted, listReusableCompletedFormats } from "@/server/db/repositories/export-jobs";

const mocks = vi.hoisted(() => ({
  listRows: vi.fn(),
}));

vi.mock("@/server/appwrite/client", () => ({
  getServerTablesDb: () => ({ listRows: mocks.listRows }),
  getServerStorage: () => ({}),
}));

vi.mock("@/server/appwrite/config", () => ({
  getAppwriteDatabaseId: () => "db",
  getAppwriteStorageBucket: () => "bucket",
}));

type RowInput = {
  createdAt: string;
  contentSignature?: null | string;
  format?: string;
  status?: string;
  storageFileId?: null | string;
};

let seq = 0;

function row(input: RowInput) {
  seq += 1;

  return {
    $id: `job-${seq}`,
    $createdAt: input.createdAt,
    $updatedAt: input.createdAt,
    projectId: "p1",
    userId: "u1",
    format: input.format ?? "png",
    status: input.status ?? "completed",
    fileName: "poster.png",
    mimeType: "image/png",
    storageFileId: "storageFileId" in input ? input.storageFileId : "file-1",
    contentSignature: input.contentSignature ?? null,
    errorMessage: null,
  };
}

function mockRows(rows: unknown[]) {
  // The repo orders by $createdAt desc; mirror that so the mock matches production order.
  mocks.listRows.mockResolvedValue({ rows });
}

const SIG = "a".repeat(64);
const OTHER_SIG = "b".repeat(64);
const MODIFIED_AT = new Date("2026-06-01T00:00:00.000Z");
const CREATED_BEFORE_MODIFICATION = "2026-01-01T00:00:00.000Z";
const CREATED_AFTER_MODIFICATION = "2026-09-01T00:00:00.000Z";
const CREATED_EVEN_LATER = "2026-09-02T00:00:00.000Z";

beforeEach(() => {
  vi.clearAllMocks();
  seq = 0;
});

describe("findReusableCompleted — content-signature keying", () => {
  it("reuses a signature match regardless of age, even one created before the last modification", async () => {
    // Simulates a non-visual save: updatedAt moved forward, but config (signature) is unchanged.
    mockRows([row({ createdAt: CREATED_BEFORE_MODIFICATION, contentSignature: SIG })]);

    const job = await findReusableCompleted("p1", "png", SIG, MODIFIED_AT);

    expect(job?.contentSignature).toBe(SIG);
  });

  it("does not reuse when the signature differs, even if the job is newer than the last modification", async () => {
    mockRows([row({ createdAt: CREATED_AFTER_MODIFICATION, contentSignature: OTHER_SIG })]);

    const job = await findReusableCompleted("p1", "png", SIG, MODIFIED_AT);

    expect(job).toBeNull();
  });

  it("does not match a different format", async () => {
    mockRows([row({ createdAt: CREATED_AFTER_MODIFICATION, contentSignature: SIG, format: "pdf" })]);

    expect(await findReusableCompleted("p1", "png", SIG, MODIFIED_AT)).toBeNull();
  });

  it("falls back to the temporal rule for legacy jobs with no signature", async () => {
    mockRows([row({ createdAt: CREATED_AFTER_MODIFICATION, contentSignature: null })]);

    const job = await findReusableCompleted("p1", "png", SIG, MODIFIED_AT);

    expect(job).not.toBeNull();
  });

  it("does not reuse a legacy job created before the last modification", async () => {
    mockRows([row({ createdAt: CREATED_BEFORE_MODIFICATION, contentSignature: null })]);

    expect(await findReusableCompleted("p1", "png", SIG, MODIFIED_AT)).toBeNull();
  });

  it("prefers a signature-matching job that still has a stored file", async () => {
    // orderDesc: newest first, but the newest lost its file.
    mockRows([
      row({ createdAt: CREATED_EVEN_LATER, contentSignature: SIG, storageFileId: null }),
      row({ createdAt: CREATED_AFTER_MODIFICATION, contentSignature: SIG, storageFileId: "file-keep" }),
    ]);

    const job = await findReusableCompleted("p1", "png", SIG, MODIFIED_AT);

    expect(job?.storageFileId).toBe("file-keep");
  });
});

describe("listReusableCompletedFormats", () => {
  it("returns both formats when each has a matching completed export", async () => {
    mockRows([
      row({ createdAt: CREATED_AFTER_MODIFICATION, contentSignature: SIG, format: "png" }),
      row({ createdAt: CREATED_EVEN_LATER, contentSignature: SIG, format: "pdf" }),
    ]);

    await expect(listReusableCompletedFormats("p1", SIG, MODIFIED_AT)).resolves.toEqual(["png", "pdf"]);
  });

  it("omits formats with no matching completed export", async () => {
    mockRows([row({ createdAt: CREATED_AFTER_MODIFICATION, contentSignature: SIG, format: "png" })]);

    await expect(listReusableCompletedFormats("p1", SIG, MODIFIED_AT)).resolves.toEqual(["png"]);
  });
});
