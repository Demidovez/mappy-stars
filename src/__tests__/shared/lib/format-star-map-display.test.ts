import { describe, expect, it } from "vitest";

import { readStarMapSummaryFromElements } from "@/server/modules/projects/project-serializers";
import { formatStarMapDisplayDate } from "@/shared/lib/format-star-map-display";

import type { EditorElement } from "@/entities/project/types";

describe("readStarMapSummaryFromElements", () => {
  it("reads date and coordinates from the first star map element", () => {
    const summary = readStarMapSummaryFromElements([
      {
        id: "el-1",
        type: "text",
        name: "Title",
        layerOrder: 0,
        x: 0,
        y: 0,
        width: 100,
        height: 40,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          text: "",
          color: "#000000",
          fontFamily: "Inter",
          fontSize: 16,
          align: "center",
        },
      } satisfies EditorElement,
      {
        id: "el-2",
        type: "star-map",
        name: "Star map",
        layerOrder: 1,
        x: 0,
        y: 0,
        width: 660,
        height: 660,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          date: "2026-04-19",
          lat: 55.7558,
          lon: 37.6173,
        },
      } as EditorElement,
    ]);

    expect(summary).toEqual({
      starMapDate: "2026-04-19",
      starMapLat: 55.7558,
      starMapLon: 37.6173,
    });
  });

  it("returns nulls when the project has no star map", () => {
    expect(readStarMapSummaryFromElements([])).toEqual({
      starMapDate: null,
      starMapLat: null,
      starMapLon: null,
    });
  });
});

describe("formatStarMapDisplayDate", () => {
  it("formats dates for the active locale", () => {
    expect(formatStarMapDisplayDate("2026-04-19", "en")).toBe("April 19, 2026");
    expect(formatStarMapDisplayDate("2026-04-19", "ru")).toContain("2026");
  });
});
