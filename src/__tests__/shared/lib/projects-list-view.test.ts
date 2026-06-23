import { describe, expect, it } from "vitest";

import { type ProjectSummary } from "@/shared/api";
import { filterProjectsByQuery, prepareProjectsList, sortProjects } from "@/shared/lib/projects-list-view";

const defaultIsoDate = "2026-01-01T00:00:00.000Z";

function makeProject(overrides: Partial<ProjectSummary> & Pick<ProjectSummary, "id" | "name">): ProjectSummary {
  return {
    backgroundColor: "#000000",
    createdAt: defaultIsoDate,
    description: null,
    elementCount: 1,
    posterHeight: 100,
    posterWidth: 100,
    starMapDate: null,
    starMapLat: null,
    starMapLon: null,
    updatedAt: defaultIsoDate,
    ...overrides,
  };
}

describe("filterProjectsByQuery", () => {
  const projects = [
    makeProject({ id: "1", name: "Wedding poster", description: "Stars over Paris" }),
    makeProject({ id: "2", name: "Birthday map", description: null }),
  ];

  it("returns all projects when the query is empty", () => {
    expect(filterProjectsByQuery(projects, "   ")).toEqual(projects);
  });

  it("matches project names and descriptions case-insensitively", () => {
    expect(filterProjectsByQuery(projects, "paris")).toEqual([projects[0]]);
    expect(filterProjectsByQuery(projects, "BIRTHDAY")).toEqual([projects[1]]);
  });
});

describe("sortProjects", () => {
  const projects = [
    makeProject({
      id: "a",
      name: "Bravo",
      createdAt: "2026-01-03T00:00:00.000Z",
      updatedAt: "2026-06-01T00:00:00.000Z",
    }),
    makeProject({
      id: "b",
      name: "Alpha",
      createdAt: defaultIsoDate,
      updatedAt: "2026-06-03T00:00:00.000Z",
    }),
    makeProject({
      id: "c",
      name: "Charlie",
      createdAt: "2026-06-01T00:00:00.000Z",
      updatedAt: defaultIsoDate,
    }),
  ];

  it("sorts by updated date descending by default", () => {
    expect(sortProjects(projects, "updated-desc").map((project) => project.id)).toEqual(["b", "a", "c"]);
  });

  it("sorts by name ascending", () => {
    expect(sortProjects(projects, "name-asc").map((project) => project.id)).toEqual(["b", "a", "c"]);
  });
});

describe("prepareProjectsList", () => {
  it("filters before sorting", () => {
    const projects = [
      makeProject({ id: "1", name: "Zulu", updatedAt: defaultIsoDate }),
      makeProject({ id: "2", name: "Alpha poster", updatedAt: "2026-06-01T00:00:00.000Z" }),
      makeProject({ id: "3", name: "Beta poster", updatedAt: "2026-03-01T00:00:00.000Z" }),
    ];

    expect(prepareProjectsList(projects, "poster", "updated-desc").map((project) => project.id)).toEqual(["2", "3"]);
  });
});
