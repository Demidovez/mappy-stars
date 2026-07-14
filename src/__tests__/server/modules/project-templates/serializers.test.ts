import { describe, expect, it } from "vitest";

import { createDefaultProjectConfig } from "@/server/modules/editor/project-config";
import {
  buildTemplatePreviewUrl,
  buildTemplateThumbUrl,
  toProjectTemplateSummary,
} from "@/server/modules/project-templates/serializers";

import type { ProjectTemplateRow } from "@/server/db/types";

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

describe("project template serializers", () => {
  it("builds thumb and preview API URLs", () => {
    expect(buildTemplateThumbUrl("abc")).toBe("/api/project-templates/abc/thumb");
    expect(buildTemplatePreviewUrl("abc")).toBe("/api/project-templates/abc/preview");
  });

  it("maps template row to public summary with both image URLs", () => {
    expect(toProjectTemplateSummary(createTemplateRow())).toEqual({
      id: "template-1",
      name: "Classic map",
      description: "A timeless star map layout.",
      thumbUrl: "/api/project-templates/template-1/thumb",
      previewUrl: "/api/project-templates/template-1/preview",
    });
  });
});
