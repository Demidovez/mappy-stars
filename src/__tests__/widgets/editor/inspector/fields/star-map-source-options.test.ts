import { describe, expect, it } from "vitest";

import { createElement } from "@/entities/project";
import { starMapSourceOptions } from "@/widgets/editor/inspector/fields/star-map-source-options";

describe("starMapSourceOptions", () => {
  it("includes the Star map data as a secondary option line", () => {
    const starMap = createElement("star-map", 0);

    if (starMap.type !== "star-map") {
      throw new Error("Expected a Star map element.");
    }

    starMap.name = "Star map Bar";
    starMap.config.date = "2026-07-11";
    starMap.config.time = "21:00:00";
    starMap.config.lat = 55.7558;
    starMap.config.lon = 37.6173;

    expect(starMapSourceOptions([starMap])).toEqual([
      {
        value: starMap.id,
        label: "Star map Bar",
        description: "7/11/2026 21:00 · 55.7558° N, 37.6173° E",
      },
    ]);
  });
});
