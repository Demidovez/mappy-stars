import { describe, expect, it } from "vitest";

import { canvasLayerZIndex, POSTER_CANVAS_BACKGROUND_Z_INDEX } from "@/widgets/editor/canvas-stage/utils/layer-style";

describe("canvasLayerZIndex", () => {
  it("stays above poster background z-index for depth 0", () => {
    expect(canvasLayerZIndex(0)).toBeGreaterThan(POSTER_CANVAS_BACKGROUND_Z_INDEX);
  });

  it("clamps negative depth so z-index never equals background", () => {
    expect(canvasLayerZIndex(-1)).toBe(POSTER_CANVAS_BACKGROUND_Z_INDEX + 1);
    expect(canvasLayerZIndex(-1)).toBeGreaterThan(POSTER_CANVAS_BACKGROUND_Z_INDEX);
  });

  it("increases with stack depth", () => {
    expect(canvasLayerZIndex(2)).toBe(canvasLayerZIndex(1) + 1);
  });
});
