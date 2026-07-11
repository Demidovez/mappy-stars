import { describe, expect, it } from "vitest";

import { createDefaultProjectConfig } from "@/server/modules/editor/project-config";
import { computeProjectContentSignature } from "@/server/modules/export/content-signature";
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
  it("uses the current config signature for project list preview cache busting", () => {
    const project = makeProjectRow({ thumbContentSignature: "stale-thumb-signature" });
    const summary = toProjectSummary(project);

    expect(summary.thumbContentSignature).toBe(computeProjectContentSignature(project));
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

  it("provides a cache-busting signature before the first thumbnail is rendered", () => {
    const project = makeProjectRow({ thumbContentSignature: null, thumbStorageFileId: null });
    const summary = toProjectSummary(project);

    expect(summary.thumbContentSignature).toBe(computeProjectContentSignature(project));
  });
});
