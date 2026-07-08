import { describe, expect, it } from "vitest";

import { DIVIDER_BUILTIN_SHAPES } from "@/shared/lib/divider-shapes/catalog";
import { DIVIDER_BUILTIN_SHAPE_LABEL_BY_ID } from "@/shared/lib/divider-shapes/divider-builtin-shape-labels";
import { filterDividerBuiltinShapesByLabel } from "@/shared/lib/divider-shapes/filter-builtin-shapes";

describe("filterDividerBuiltinShapesByLabel", () => {
  it("returns all shapes when query is empty", () => {
    expect(
      filterDividerBuiltinShapesByLabel(
        DIVIDER_BUILTIN_SHAPES,
        "",
        (shape) => DIVIDER_BUILTIN_SHAPE_LABEL_BY_ID[shape.id],
      ),
    ).toHaveLength(DIVIDER_BUILTIN_SHAPES.length);
  });

  it("filters by localized label case-insensitively", () => {
    const result = filterDividerBuiltinShapesByLabel(
      DIVIDER_BUILTIN_SHAPES,
      "scroll",
      (shape) => DIVIDER_BUILTIN_SHAPE_LABEL_BY_ID[shape.id],
    );

    expect(result).toHaveLength(3);
    expect(result.map((shape) => shape.id)).toEqual(["floral-scroll-a", "floral-scroll-g", "floral-scroll-h"]);
  });

  it("returns empty array when nothing matches", () => {
    const result = filterDividerBuiltinShapesByLabel(
      DIVIDER_BUILTIN_SHAPES,
      "zzzz",
      (shape) => DIVIDER_BUILTIN_SHAPE_LABEL_BY_ID[shape.id],
    );

    expect(result).toEqual([]);
  });
});
