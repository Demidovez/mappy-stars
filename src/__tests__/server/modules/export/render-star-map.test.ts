import { beforeEach, describe, expect, it, vi } from "vitest";

import type { RenderableElement } from "@/server/modules/export/element-renderers/types";
import type { ProjectRow } from "@/server/modules/export/types";

const { getStarMapSvgWithOverrides } = vi.hoisted(() => ({
  getStarMapSvgWithOverrides: vi.fn<(...args: unknown[]) => Promise<string>>(),
}));

vi.mock("@/server/modules/projects/star-map-service", () => ({
  getStarMapSvgWithOverrides,
}));

// Imported after the mock is registered.
const { renderStarMap } = await import("@/server/modules/export/element-renderers/render-star-map");

/** A minimal baked-map SVG carrying a text label, like the real skeleton bake produces. */
const MAP_SVG =
  '<svg width="1000" height="1000" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" data-render-mode="skeleton">' +
  '<circle cx="500" cy="500" r="480" fill="#000000" />' +
  '<g data-label-kind="constellation-name"><text x="500" y="120" fill="#ffffff" font-family="Inter, sans-serif">Ursa Major</text></g>' +
  "</svg>";

function starMapElement(): RenderableElement {
  return {
    config: {},
    height: 800,
    id: "map-1",
    layerOrder: 0,
    type: "star-map",
    visible: true,
    width: 800,
    x: 200,
    y: 300,
  } as unknown as RenderableElement;
}

const project = { id: "proj-1" } as unknown as ProjectRow;

describe("renderStarMap", () => {
  beforeEach(() => {
    getStarMapSvgWithOverrides.mockReset();
    getStarMapSvgWithOverrides.mockResolvedValue(MAP_SVG);
  });

  it("inlines the map as a nested <svg> so resvg keeps the text labels", async () => {
    const markup = await renderStarMap(starMapElement(), project);

    // Regression guard: the map must NOT be embedded via a data-URL <image>, because
    // resvg silently drops every <text> inside a referenced SVG image.
    expect(markup).not.toContain("data:image/svg+xml");
    expect(markup).not.toContain("<image");

    // The label survives as real markup in the poster document tree.
    expect(markup).toContain("<text");
    expect(markup).toContain("Ursa Major");
  });

  it("positions the nested viewport at the element box and keeps the intrinsic viewBox", async () => {
    const markup = await renderStarMap(starMapElement(), project);

    expect(markup).toContain('x="200"');
    expect(markup).toContain('y="300"');
    expect(markup).toContain('width="800"');
    expect(markup).toContain('height="800"');
    expect(markup).toContain('preserveAspectRatio="xMidYMid meet"');
    expect(markup).toContain('viewBox="0 0 1000 1000"');
    // The map's intrinsic 1000x1000 size is overridden by the element box, not kept.
    expect(markup).not.toContain('width="1000"');
  });

  it("falls back to an <image> embed when the map markup has no <svg> root", async () => {
    getStarMapSvgWithOverrides.mockResolvedValue("not svg at all");

    const markup = await renderStarMap(starMapElement(), project);

    expect(markup).toContain("<image");
    expect(markup).toContain("data:image/svg+xml");
  });
});
