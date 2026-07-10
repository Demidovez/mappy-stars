import { describe, expect, it } from "vitest";

import {
  type FrameDefinition,
  layoutFrame,
  type PartAsset,
  renderFrameSvg,
  type ResolvedPart,
} from "@/shared/lib/frame-engine";

function part(id: string, width = 100, height = 100): PartAsset {
  return { id, source: { kind: "inline", svg: "<svg/>" }, size: { width, height } };
}

const CORNER_PART: ResolvedPart = {
  inner: `<path d="M0 0 L40 0 L0 40 Z" fill="currentColor"/>`,
  viewBox: { x: 0, y: 0, width: 100, height: 100 },
};

const EDGE_PART: ResolvedPart = {
  inner: `<rect width="40" height="20" fill="currentColor"/>`,
  viewBox: { x: 0, y: 0, width: 40, height: 20 },
};

const RESOLVED: Record<string, ResolvedPart> = { corner: CORNER_PART, edge: EDGE_PART };

function frame(): FrameDefinition {
  return {
    id: "t",
    parts: { corner: part("corner"), edge: part("edge", 40, 20) },
    thickness: 20,
    layers: [
      {
        corners: { template: { partId: "corner", size: 30 } },
        edges: { all: { partId: "edge", distribution: { kind: "repeat" } } },
      },
    ],
  };
}

function countMatches(svg: string, re: RegExp): number {
  return svg.match(re)?.length ?? 0;
}

describe("renderFrameSvg", () => {
  it("wraps the frame in a root svg with the target viewBox and color", () => {
    const svg = renderFrameSvg(layoutFrame(frame(), { width: 400, height: 300 }), RESOLVED, { color: "#cbd5e1" });

    expect(svg.startsWith("<svg ")).toBe(true);
    expect(svg).toContain('viewBox="0 0 400 300"');
    expect(svg).toContain('color="#cbd5e1"');
    expect(svg.endsWith("</svg>")).toBe(true);
  });

  it("emits each distinct part once in <defs> and references it via <use>", () => {
    const layout = layoutFrame(frame(), { width: 400, height: 400 });
    const svg = renderFrameSvg(layout, RESOLVED, {});
    const renderable = layout.placements.filter((p) => p.dest.width > 0 && p.dest.height > 0);

    // Two distinct parts → two groups in defs.
    expect(countMatches(svg, /<g id="fe-p\d+">/g)).toBe(2);
    // One <use> per renderable placement.
    expect(countMatches(svg, /<use /g)).toBe(renderable.length);
  });

  it("windows each placement through a nested <svg viewBox> viewport", () => {
    const svg = renderFrameSvg(layoutFrame(frame(), { width: 400, height: 400 }), RESOLVED, {});

    expect(svg).toContain('preserveAspectRatio="none"');
    // Corner uses the full 100×100 source window.
    expect(svg).toContain('viewBox="0 0 100 100"');
  });

  it("applies along-track flips as a scale(-1 1) transform", () => {
    const layout = layoutFrame(
      { ...frame(), layers: [{ edges: { all: { partId: "edge", distribution: { kind: "flip" } } } }] },
      { width: 400, height: 400 },
    );

    const svg = renderFrameSvg(layout, RESOLVED, {});

    expect(svg).toContain("scale(-1 1)");
  });

  it("skips placements whose part is not resolved", () => {
    const svg = renderFrameSvg(layoutFrame(frame(), { width: 400, height: 400 }), { edge: EDGE_PART }, {});

    // Corner part missing → no corner group, only the edge group.
    expect(countMatches(svg, /<g id="fe-p\d+">/g)).toBe(1);
  });

  it("produces no placements body for a degenerate target", () => {
    const svg = renderFrameSvg(layoutFrame(frame(), { width: 0, height: 400 }), RESOLVED, {});

    expect(countMatches(svg, /<use /g)).toBe(0);
  });
});
