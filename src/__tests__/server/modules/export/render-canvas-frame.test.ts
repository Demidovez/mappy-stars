// @vitest-environment node
import { Resvg } from "@resvg/resvg-js";
import { describe, expect, it } from "vitest";

import { renderCanvasFrame } from "@/server/modules/export/element-renderers/render-canvas-frame";

import type { RenderableElement } from "@/server/modules/export/element-renderers/types";

function nineSliceFrameElement(width: number, height: number): RenderableElement {
  return {
    id: "frame-element-1",
    type: "canvas-frame",
    name: "frame",
    layerOrder: 0,
    rotation: 0,
    locked: false,
    visible: true,
    x: 0,
    y: 0,
    width,
    height,
    config: {
      type: "nine-slice",
      nineSlice: { builtinId: "frame-1" },
      color: "#cbd5e1",
      strokeWidth: 60,
      inset: 20,
      opacity: 100,
    },
  };
}

describe("renderCanvasFrame — builtin frame shape, 9-slice", () => {
  it("renders a valid, non-blank frame SVG for an A4-portrait-sized poster", async () => {
    const svg = await renderCanvasFrame(nineSliceFrameElement(400, 600));

    expect(svg).toContain("<defs>");
    expect(svg).toContain("<use ");

    const png = new Resvg(svg, { fitTo: { mode: "width", value: 400 } }).render().asPng();

    expect(png.length).toBeGreaterThan(1000);
  });

  it("renders for a square custom poster size", async () => {
    const svg = await renderCanvasFrame(nineSliceFrameElement(500, 500));
    const png = new Resvg(svg, { fitTo: { mode: "width", value: 500 } }).render().asPng();

    expect(png.length).toBeGreaterThan(1000);
  });

  it("falls back to a placeholder when the builtin id is invalid", async () => {
    const element = nineSliceFrameElement(400, 600);

    element.config.nineSlice = { builtinId: "does-not-exist" };

    const svg = await renderCanvasFrame(element);
    // coerceFrameShapeSource falls back to the default frame, so this still renders real artwork.
    const png = new Resvg(svg, { fitTo: { mode: "width", value: 400 } }).render().asPng();

    expect(png.length).toBeGreaterThan(1000);
  });
});
