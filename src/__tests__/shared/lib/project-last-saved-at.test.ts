import { describe, expect, it } from "vitest";

import { resolveProjectLastSavedAt } from "@/shared/lib/project-last-saved-at";
import { sortProjects } from "@/shared/lib/projects-list-view";

import type { ProjectSummary } from "@/shared/api";

function makeProject(overrides: Partial<ProjectSummary> & Pick<ProjectSummary, "id">): ProjectSummary {
  const { id, ...rest } = overrides;

  return {
    backgroundColor: "#000000",
    createdAt: "2026-01-01T00:00:00.000Z",
    elementCount: 1,
    height: 100,
    id,
    lastSavedAt: null,
    name: id,
    starMapDate: null,
    starMapLat: null,
    starMapLon: null,
    thumbContentSignature: null,
    updatedAt: "2026-01-01T00:00:00.000Z",
    width: 100,
    ...rest,
  };
}

describe("resolveProjectLastSavedAt", () => {
  it("prefers lastSavedAt when present", () => {
    expect(
      resolveProjectLastSavedAt({
        lastSavedAt: "2026-07-07T10:00:00.000Z",
        updatedAt: "2026-07-10T10:00:00.000Z",
      }),
    ).toBe("2026-07-07T10:00:00.000Z");
  });

  it("falls back to updatedAt when lastSavedAt is null", () => {
    expect(
      resolveProjectLastSavedAt({
        lastSavedAt: null,
        updatedAt: "2026-07-10T10:00:00.000Z",
      }),
    ).toBe("2026-07-10T10:00:00.000Z");
  });
});

describe("sortProjects last-saved ordering", () => {
  it("sorts by lastSavedAt instead of updatedAt when both differ", () => {
    const projects = [
      makeProject({
        id: "older-save",
        lastSavedAt: "2026-07-01T00:00:00.000Z",
        updatedAt: "2026-07-10T00:00:00.000Z",
      }),
      makeProject({
        id: "newer-save",
        lastSavedAt: "2026-07-09T00:00:00.000Z",
        updatedAt: "2026-07-02T00:00:00.000Z",
      }),
    ];

    expect(sortProjects(projects, "updated-desc").map((project) => project.id)).toEqual(["newer-save", "older-save"]);
  });
});
