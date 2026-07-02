import { describe, expect, it } from "vitest";

import { DIVIDER_BUILTIN_SHAPES } from "@/shared/lib/divider-shapes/catalog";
import { filterDividerBuiltinShapesByLabel } from "@/shared/lib/divider-shapes/filter-builtin-shapes";

const labels: Record<(typeof DIVIDER_BUILTIN_SHAPES)[number]["id"], string> = {
  "floral-scroll-a": "Floral scroll A",
  "floral-scroll-b": "Floral scroll B",
  "floral-scroll-c": "Floral scroll C",
  "floral-scroll-d": "Floral scroll D",
  "floral-scroll-e": "Floral scroll E",
  "floral-scroll-f": "Floral scroll F",
  "floral-scroll-g": "Floral scroll G",
  "floral-scroll-h": "Floral scroll H",
};

describe("filterDividerBuiltinShapesByLabel", () => {
  it("returns all shapes when query is empty", () => {
    expect(filterDividerBuiltinShapesByLabel(DIVIDER_BUILTIN_SHAPES, "", (shape) => labels[shape.id])).toHaveLength(
      DIVIDER_BUILTIN_SHAPES.length,
    );
  });

  it("filters by localized label case-insensitively", () => {
    const result = filterDividerBuiltinShapesByLabel(DIVIDER_BUILTIN_SHAPES, "floral", (shape) => labels[shape.id]);

    expect(result).toHaveLength(8);
    expect(result.map((shape) => shape.id)).toEqual([
      "floral-scroll-a",
      "floral-scroll-b",
      "floral-scroll-c",
      "floral-scroll-d",
      "floral-scroll-e",
      "floral-scroll-f",
      "floral-scroll-g",
      "floral-scroll-h",
    ]);
  });

  it("returns empty array when nothing matches", () => {
    const result = filterDividerBuiltinShapesByLabel(DIVIDER_BUILTIN_SHAPES, "zzzz", (shape) => labels[shape.id]);

    expect(result).toEqual([]);
  });
});
