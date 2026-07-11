import { describe, expect, it } from "vitest";

import {
  findCanvasFrameNineSliceElementId,
  findCustomShapeDividerElementId,
} from "@/shared/lib/inspector-section-targets";

import type { EditorElement } from "@/entities/project";

function canvasFrame(id: string, type: string): EditorElement {
  return {
    id,
    type: "canvas-frame",
    config: { type },
  } as EditorElement;
}

function divider(id: string, type: string): EditorElement {
  return {
    id,
    type: "divider",
    config: { type },
  } as EditorElement;
}

describe("findCanvasFrameNineSliceElementId", () => {
  it("returns the first canvas frame with nine-slice type", () => {
    const elements = [
      canvasFrame("solid-frame", "solid"),
      canvasFrame("custom-frame", "nine-slice"),
      canvasFrame("other-custom-frame", "nine-slice"),
    ];

    expect(findCanvasFrameNineSliceElementId(elements)).toBe("custom-frame");
  });

  it("returns null when no canvas frame uses nine-slice", () => {
    const elements = [canvasFrame("solid-frame", "solid"), canvasFrame("dashed-frame", "dashed")];

    expect(findCanvasFrameNineSliceElementId(elements)).toBeNull();
  });

  it("ignores non-canvas-frame elements", () => {
    const elements = [divider("divider", "custom-shape")];

    expect(findCanvasFrameNineSliceElementId(elements)).toBeNull();
  });
});

describe("findCustomShapeDividerElementId", () => {
  it("returns the first divider with custom-shape type", () => {
    const elements = [divider("line-divider", "line"), divider("custom-divider", "custom-shape")];

    expect(findCustomShapeDividerElementId(elements)).toBe("custom-divider");
  });
});
