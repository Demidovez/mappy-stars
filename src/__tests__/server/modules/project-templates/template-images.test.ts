import { Readable } from "node:stream";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { createDefaultProjectConfig } from "@/server/modules/editor/project-config";
import {
  generateTemplateImageStorageFileIds,
  getTemplatePreviewStream,
} from "@/server/modules/project-templates/template-thumb-service";

import type { ProjectTemplateRow } from "@/server/db/types";

const { mockCreateFile, mockDeleteFile, mockGetFileDownload, mockRenderProjectRasterPng, mockGenerateThumbFromBuffer } =
  vi.hoisted(() => ({
    mockCreateFile: vi.fn(),
    mockDeleteFile: vi.fn(),
    mockGetFileDownload: vi.fn(),
    mockRenderProjectRasterPng: vi.fn(),
    mockGenerateThumbFromBuffer: vi.fn(),
  }));

vi.mock("@/server/appwrite/client", () => ({
  getServerStorage: () => ({
    createFile: mockCreateFile,
    deleteFile: mockDeleteFile,
    getFileDownload: mockGetFileDownload,
  }),
}));

vi.mock("@/server/appwrite/config", () => ({
  getAppwriteStorageBucket: () => "bucket",
}));

vi.mock("@/server/modules/projects/project-thumb-service", () => ({
  renderProjectRasterPng: mockRenderProjectRasterPng,
}));

vi.mock("@/server/modules/user-images/thumb-generator", () => ({
  TEMPLATE_PREVIEW_MAX_EDGE_PX: 1600,
  TEMPLATE_THUMB_MAX_EDGE_PX: 600,
  generateThumbFromBuffer: mockGenerateThumbFromBuffer,
}));

function createTemplateRow(overrides: Partial<ProjectTemplateRow> = {}): ProjectTemplateRow {
  const now = new Date("2026-07-14T12:00:00.000Z");

  return {
    id: "template-1",
    sourceProjectId: "project-1",
    name: "Classic map",
    description: "A timeless star map layout.",
    config: createDefaultProjectConfig(),
    disabled: false,
    thumbStorageFileId: "thumb-file",
    previewStorageFileId: "preview-file",
    sortOrder: 0,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("template image service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRenderProjectRasterPng.mockResolvedValue(Buffer.from("png"));
    mockGenerateThumbFromBuffer
      .mockResolvedValueOnce({ buffer: Buffer.from("preview-webp"), widthPx: 1200, heightPx: 1600 })
      .mockResolvedValueOnce({ buffer: Buffer.from("thumb-webp"), widthPx: 300, heightPx: 400 });
    mockCreateFile.mockResolvedValue(undefined);
    mockGetFileDownload.mockResolvedValue(new ArrayBuffer(8));
  });

  it("generates preview and thumb storage file ids from one raster render", async () => {
    const ids = await generateTemplateImageStorageFileIds(createTemplateRow(), "admin-1");

    expect(mockRenderProjectRasterPng).toHaveBeenCalledTimes(1);
    expect(mockGenerateThumbFromBuffer).toHaveBeenCalledTimes(2);
    expect(mockCreateFile).toHaveBeenCalledTimes(2);
    expect(typeof ids.previewStorageFileId).toBe("string");
    expect(typeof ids.thumbStorageFileId).toBe("string");
    expect(ids.previewStorageFileId.length).toBeGreaterThan(0);
    expect(ids.thumbStorageFileId.length).toBeGreaterThan(0);
    expect(ids.previewStorageFileId).not.toBe(ids.thumbStorageFileId);
  });

  it("falls back to thumb stream when preview file id is missing", async () => {
    const template = createTemplateRow({ previewStorageFileId: null });
    const stream = await getTemplatePreviewStream(template);

    expect(mockGetFileDownload).toHaveBeenCalledWith({
      bucketId: "bucket",
      fileId: "thumb-file",
    });
    expect(stream.stream).toBeInstanceOf(Readable);
    expect(stream.mimeType).toBe("image/webp");
    expect(stream.etag).toBe(`W/"template-thumb-${template.id}-${template.updatedAt.getTime()}"`);
  });

  it("serves preview stream when preview file id exists", async () => {
    const template = createTemplateRow();
    const stream = await getTemplatePreviewStream(template);

    expect(mockGetFileDownload).toHaveBeenCalledWith({
      bucketId: "bucket",
      fileId: "preview-file",
    });
    expect(stream.etag).toBe(`W/"template-preview-${template.id}-${template.updatedAt.getTime()}"`);
  });
});
