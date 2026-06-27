import { describe, expect, it } from "vitest";

import { type DateElement } from "@/entities/project";
import { selectionBoundsInPoster } from "@/widgets/editor/canvas-stage/utils/selection-bounds";

function makeDateElement(overrides: Partial<DateElement> = {}): DateElement {
  return {
    config: {
      color: "#ffffff",
      date: "2026-06-26",
      fontFamily: "Inter",
      fontSize: 24,
      fontWeight: 400,
      format: "long",
    },
    height: 40,
    id: "date-1",
    layerOrder: 1,
    locked: false,
    name: "Date",
    rotation: 0,
    type: "date",
    visible: true,
    width: 200,
    x: 100,
    y: 200,
    ...overrides,
  };
}

describe("selectionBoundsInPoster", () => {
  it("returns axis-aligned bounds for an unrotated element", () => {
    const bounds = selectionBoundsInPoster(makeDateElement());

    expect(bounds).toEqual({
      bottom: 240,
      left: 100,
      right: 300,
      top: 200,
    });
  });

  it("expands bounds for a rotated element", () => {
    const unrotated = selectionBoundsInPoster(makeDateElement({ height: 100, width: 100 }));
    const rotated = selectionBoundsInPoster(makeDateElement({ height: 100, rotation: 45, width: 100 }));
    const unrotatedArea = (unrotated.right - unrotated.left) * (unrotated.bottom - unrotated.top);
    const rotatedArea = (rotated.right - rotated.left) * (rotated.bottom - rotated.top);

    expect(rotatedArea).toBeGreaterThan(unrotatedArea);
  });
});
