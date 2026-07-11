import { describe, expect, it } from "vitest";

import { computeProjectContentSignature } from "@/server/modules/export/content-signature";

import type { ProjectRow } from "@/server/db/types";

function project(overrides: Partial<ProjectRow>): ProjectRow {
  return {
    id: "p1",
    name: "Poster",
    ownerId: "u1",
    guestTokenHash: null,
    guestTokenExpiresAt: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    thumbStorageFileId: null,
    thumbContentSignature: null,
    lastSavedAt: null,
    config: { width: 100, height: 200, elements: [] } as unknown as ProjectRow["config"],
    ...overrides,
  };
}

describe("computeProjectContentSignature", () => {
  it("is a stable 64-char hex digest of the config", () => {
    const sig = computeProjectContentSignature(project({}));

    expect(sig).toMatch(/^[0-9a-f]{64}$/);
    expect(computeProjectContentSignature(project({}))).toBe(sig);
  });

  it("ignores non-visual project fields (name, mtime, ownership)", () => {
    const base = computeProjectContentSignature(project({}));

    expect(computeProjectContentSignature(project({ name: "Renamed" }))).toBe(base);
    expect(computeProjectContentSignature(project({ updatedAt: new Date("2030-06-06T00:00:00.000Z") }))).toBe(base);
    expect(computeProjectContentSignature(project({ ownerId: "someone-else" }))).toBe(base);
  });

  it("changes when the render-relevant config changes", () => {
    const base = computeProjectContentSignature(project({}));

    const resized = computeProjectContentSignature(
      project({ config: { width: 100, height: 300, elements: [] } as unknown as ProjectRow["config"] }),
    );

    expect(resized).not.toBe(base);
  });
});
