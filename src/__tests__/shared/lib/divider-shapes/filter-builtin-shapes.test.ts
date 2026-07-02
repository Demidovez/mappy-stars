import { describe, expect, it } from "vitest";

import { DIVIDER_BUILTIN_SHAPES } from "@/shared/lib/divider-shapes/catalog";
import { filterDividerBuiltinShapesByLabel } from "@/shared/lib/divider-shapes/filter-builtin-shapes";

const labels: Record<(typeof DIVIDER_BUILTIN_SHAPES)[number]["id"], string> = {
  "floral-scroll-a": "Floral scroll A",
  "floral-scroll-b": "Floral scroll B",
};

describe("filterDividerBuiltinShapesByLabel", () => {
  it("returns all shapes when query is empty", () => {
    expect(filterDividerBuiltinShapesByLabel(DIVIDER_BUILTIN_SHAPES, "", (shape) => labels[shape.id])).toHaveLength(
      DIVIDER_BUILTIN_SHAPES.length,
    );
  });

  it("filters by localized label case-insensitively", () => {
    const result = filterDividerBuiltinShapesByLabel(DIVIDER_BUILTIN_SHAPES, "floral", (shape) => labels[shape.id]);

    expect(result).toHaveLength(2);
    expect(result.map((shape) => shape.id)).toEqual(["floral-scroll-a", "floral-scroll-b"]);
  });

  it("returns empty array when nothing matches", () => {
    const result = filterDividerBuiltinShapesByLabel(DIVIDER_BUILTIN_SHAPES, "zzzz", (shape) => labels[shape.id]);

    expect(result).toEqual([]);
  });
});
