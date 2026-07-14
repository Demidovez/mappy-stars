import { describe, expect, it } from "vitest";

import { type ProjectSummary } from "@/shared/api";
import { upsertProjectSummaryInList } from "@/shared/lib/projects-list-view";

function summary(id: string): ProjectSummary {
  return {
    id,
    name: `Project ${id}`,
    width: 100,
    height: 200,
    backgroundColor: "#ffffff",
    elementCount: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    lastSavedAt: null,
    thumbContentSignature: null,
    starMapDate: null,
    starMapLat: null,
    starMapLon: null,
  };
}

describe("upsertProjectSummaryInList", () => {
  it("prepends a project that is not already in the list", () => {
    const existing = [summary("a")];
    const next = summary("b");

    expect(upsertProjectSummaryInList(existing, next).map((project) => project.id)).toEqual(["b", "a"]);
  });

  it("merges an existing project by id", () => {
    const existing = [summary("a")];
    const next = { ...summary("a"), name: "Renamed" };

    expect(upsertProjectSummaryInList(existing, next)).toEqual([next]);
  });
});
