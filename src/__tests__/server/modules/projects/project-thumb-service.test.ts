import { beforeEach, describe, expect, it, vi } from "vitest";

import { createDefaultProjectConfig } from "@/server/modules/editor/project-config";
import { computeProjectContentSignature } from "@/server/modules/export/content-signature";
import { scheduleProjectThumbRefresh } from "@/server/modules/projects/project-thumb-scheduler";

import type { ProjectRow } from "@/server/db/types";

type UpdateThumbInput = {
  thumbContentSignature: string;
  thumbStorageFileId: string;
};

const mocks = vi.hoisted(() => ({
  findById: vi.fn(),
  updateThumb: vi.fn(),
  renderProjectSvg: vi.fn(),
  generateThumbFromBuffer: vi.fn(),
  createFile: vi.fn(),
  getFileDownload: vi.fn(),
  deleteFile: vi.fn(),
  captureException: vi.fn(),
}));

vi.mock("@/server/db/repositories/projects", () => ({
  findById: mocks.findById,
  updateThumb: mocks.updateThumb,
}));

vi.mock("@/server/modules/export/project-renderer", () => ({
  renderProjectSvg: mocks.renderProjectSvg,
}));

vi.mock("@/server/modules/user-images/thumb-generator", () => ({
  generateThumbFromBuffer: mocks.generateThumbFromBuffer,
  PROJECT_THUMB_RASTER_MAX_EDGE_PX: 512,
  PROJECT_THUMB_WEBP_MAX_EDGE_PX: 400,
}));

vi.mock("@resvg/resvg-js", () => ({
  Resvg: class {
    constructor() {}

    render() {
      return {
        asPng: () => Buffer.from("png"),
      };
    }
  },
}));

vi.mock("@/server/appwrite/client", () => ({
  getServerStorage: () => ({
    createFile: mocks.createFile,
    getFileDownload: mocks.getFileDownload,
    deleteFile: mocks.deleteFile,
  }),
}));

vi.mock("@/server/appwrite/config", () => ({
  getAppwriteStorageBucket: () => "test-bucket",
}));

vi.mock("@sentry/nextjs", () => ({
  captureException: mocks.captureException,
}));

vi.mock("node-appwrite", () => ({
  ID: {
    unique: () => "storage-file-id",
  },
}));

vi.mock("node-appwrite/file", () => ({
  InputFile: {
    fromBuffer: vi.fn(() => ({})),
  },
}));

function makeProjectRow(overrides: Partial<ProjectRow> = {}): ProjectRow {
  const now = new Date("2026-01-01T00:00:00.000Z");

  return {
    id: "proj-1",
    name: "Poster",
    ownerId: "user-1",
    guestTokenHash: null,
    guestTokenExpiresAt: null,
    config: createDefaultProjectConfig(),
    thumbStorageFileId: null,
    thumbContentSignature: null,
    lastSavedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.renderProjectSvg.mockResolvedValue("<svg></svg>");
  mocks.generateThumbFromBuffer.mockResolvedValue({
    buffer: Buffer.from("webp"),
    widthPx: 100,
    heightPx: 100,
  });
  mocks.createFile.mockResolvedValue(undefined);
  mocks.updateThumb.mockImplementation((_projectId: string, input: UpdateThumbInput) =>
    Promise.resolve(
      makeProjectRow({
        thumbStorageFileId: input.thumbStorageFileId,
        thumbContentSignature: input.thumbContentSignature,
      }),
    ),
  );
});

async function flushThumbJobs(): Promise<void> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await new Promise((resolve) => {
      setTimeout(resolve, 10);
    });
  }
}

describe("scheduleProjectThumbRefresh", () => {
  it("skips regeneration when the stored thumb signature already matches", async () => {
    const project = makeProjectRow({
      thumbContentSignature: computeProjectContentSignature(makeProjectRow()),
      thumbStorageFileId: "thumb-1",
    });

    mocks.findById.mockResolvedValue(project);

    scheduleProjectThumbRefresh("proj-1", project.thumbContentSignature ?? "");
    await flushThumbJobs();

    expect(mocks.renderProjectSvg).not.toHaveBeenCalled();
    expect(mocks.updateThumb).not.toHaveBeenCalled();
  });

  it("discards stale renders when a newer save changed the signature before completion", async () => {
    const project = makeProjectRow({
      thumbContentSignature: null,
    });

    mocks.findById.mockResolvedValue(project);

    scheduleProjectThumbRefresh("proj-1", "stale-signature");
    await flushThumbJobs();

    expect(mocks.renderProjectSvg).not.toHaveBeenCalled();
    expect(mocks.updateThumb).not.toHaveBeenCalled();
  });

  it("generates and stores a thumb when the signature is missing", async () => {
    const project = makeProjectRow({
      thumbContentSignature: null,
      thumbStorageFileId: null,
    });

    const signature = computeProjectContentSignature(project);

    mocks.findById.mockResolvedValue(project);

    scheduleProjectThumbRefresh("proj-1", signature);
    await flushThumbJobs();

    expect(mocks.renderProjectSvg).toHaveBeenCalledTimes(1);
    expect(mocks.captureException).not.toHaveBeenCalled();
    expect(mocks.updateThumb).toHaveBeenCalledWith("proj-1", {
      thumbStorageFileId: "storage-file-id",
      thumbContentSignature: signature,
    });
  });
});
