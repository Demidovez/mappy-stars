// @vitest-environment node
import { Resvg } from "@resvg/resvg-js";
import { describe, expect, it, vi } from "vitest";

import { renderCanvasFrame } from "@/server/modules/export/element-renderers/render-canvas-frame";

import type { RenderableElement } from "@/server/modules/export/element-renderers/types";
import type { ProjectRow } from "@/server/modules/export/types";

// The builtin catalog is empty, so exercise the server glue through the user-uploaded-SVG path instead.
// The SVG is inlined in the factory because `vi.mock` is hoisted above top-level declarations.
vi.mock("@/server/modules/user-images/user-images-service", () => ({
  readFileBufferForOwner: vi.fn().mockResolvedValue({
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect x="20" y="20" width="360" height="360" fill="none" stroke="#000000" stroke-width="24"/></svg>`,
      "utf8",
    ),
  }),
}));

const project = { ownerId: "owner-1" } as ProjectRow;

function nineSliceFrameElement(): RenderableElement {
  return {
    id: "frame-1",
    type: "canvas-frame",
    name: "frame",
    layerOrder: 0,
    rotation: 0,
    locked: false,
    visible: true,
    x: 0,
    y: 0,
    width: 400,
    height: 600,
    config: {
      type: "nine-slice",
      nineSlice: {
        kind: "user",
        userImageId: "userframe1",
        slice: { top: 100, right: 100, bottom: 100, left: 100 },
      },
      color: "#cbd5e1",
      strokeWidth: 60,
      inset: 20,
      opacity: 100,
    },
  };
}

describe("renderCanvasFrame — nine-slice through the frame engine", () => {
  it("loads the user sheet and renders a valid, non-blank frame SVG", async () => {
    const svg = await renderCanvasFrame(nineSliceFrameElement(), project);

    // Engine output: single root, shared def, use references, poster viewBox.
    expect(svg).toContain('viewBox="0 0 400 600"');
    expect(svg).toContain("<defs>");
    expect(svg).toContain("<use ");
    expect(svg).toContain("#cbd5e1");

    // The whole element rasterizes to a non-trivial PNG (the frame is actually drawn).
    const png = new Resvg(svg, { fitTo: { mode: "width", value: 400 } }).render().asPng();

    expect(png.length).toBeGreaterThan(1000);
  });
});
