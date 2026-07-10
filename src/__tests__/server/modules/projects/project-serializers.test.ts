import { describe, expect, it } from "vitest";

import { createDefaultProjectConfig } from "@/server/modules/editor/project-config";
import { toProjectSummary } from "@/server/modules/projects/project-serializers";

import type { ProjectRow } from "@/server/db/types";

function makeProjectRow(overrides: Partial<ProjectRow> = {}): ProjectRow {
  const now = new Date("2026-01-01T00:00:00.000Z");

  return {
    id: "proj-1",
    name: "Untitled poster",
    ownerId: "user-1",
    guestTokenHash: null,
    guestTokenExpiresAt: null,
    config: createDefaultProjectConfig(),
    thumbStorageFileId: "thumb-file-1",
    thumbContentSignature: "abc123",
    lastSavedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("toProjectSummary", () => {
  it("includes thumbContentSignature for project list preview cache busting", () => {
    const summary = toProjectSummary(makeProjectRow({ thumbContentSignature: "deadbeef" }));

    expect(summary.thumbContentSignature).toBe("deadbeef");
  });

  it("includes lastSavedAt from the project row", () => {
    const savedAt = new Date("2026-07-07T12:00:00.000Z");
    const summary = toProjectSummary(makeProjectRow({ lastSavedAt: savedAt }));

    expect(summary.lastSavedAt).toBe(savedAt.toISOString());
  });

  it("returns null lastSavedAt when the project has no stored editor save timestamp", () => {
    const summary = toProjectSummary(makeProjectRow({ thumbContentSignature: null, thumbStorageFileId: null }));

    expect(summary.lastSavedAt).toBeNull();
  });

  it("returns null thumbContentSignature when the project has no stored thumb", () => {
    const summary = toProjectSummary(makeProjectRow({ thumbContentSignature: null, thumbStorageFileId: null }));

    expect(summary.thumbContentSignature).toBeNull();
  });
});
