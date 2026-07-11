import { beforeEach, describe, expect, it, vi } from "vitest";

import { buildEditorStatePayload } from "@/server/modules/projects/editor-state-payload";

const mocks = vi.hoisted(() => ({
  listReusableCompletedFormats: vi.fn(),
}));

vi.mock("@/server/db/repositories/export-jobs", () => ({
  listReusableCompletedFormats: mocks.listReusableCompletedFormats,
}));

const PROJECT = {
  id: "proj-1",
  name: "Poster",
  ownerId: "user-1",
  guestTokenHash: null,
  guestTokenExpiresAt: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-06-01T00:00:00.000Z"),
  thumbStorageFileId: null,
  thumbContentSignature: null,
  lastSavedAt: null,
  config: {
    version: 1 as const,
    width: 2480,
    height: 3508,
    posterSizePresetId: "a4" as const,
    background: {
      color: "#ffffff",
      imageId: null,
      objectFit: "cover" as const,
      objectPosition: "center" as const,
      imageVisible: true,
    },
    elements: [],
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.listReusableCompletedFormats.mockResolvedValue(["png"]);
});

describe("buildEditorStatePayload", () => {
  it("includes export metadata and reusable formats for authenticated editor loads", async () => {
    const payload = await buildEditorStatePayload(PROJECT);

    expect(payload.id).toBe("proj-1");
    expect(payload.exportContentSignature).toMatch(/^[0-9a-f]{64}$/);
    expect(payload.reusableExportFormats).toEqual(["png"]);
    expect(mocks.listReusableCompletedFormats).toHaveBeenCalledWith(
      "proj-1",
      payload.exportContentSignature,
      PROJECT.updatedAt,
    );
  });

  it("skips the reuse lookup for guest editor loads", async () => {
    const payload = await buildEditorStatePayload(PROJECT, { includeReusableFormats: false });

    expect(payload.reusableExportFormats).toEqual([]);
    expect(mocks.listReusableCompletedFormats).not.toHaveBeenCalled();
  });
});
