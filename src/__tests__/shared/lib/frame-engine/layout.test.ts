import { describe, expect, it } from "vitest";

import {
  type EdgeSide,
  type FrameDefinition,
  layoutFrame,
  type LayoutResult,
  type PartAsset,
  type Placement,
} from "@/shared/lib/frame-engine";

function req<T>(value: T | undefined): T {
  if (value === undefined) {
    throw new Error("expected a value");
  }

  return value;
}

function part(id: string, width = 100, height = 100): PartAsset {
  return { id, source: { kind: "inline", svg: "<svg/>" }, size: { width, height } };
}

/** Corners 30×30, band thickness 20, edge motif 40×20 repeated. */
function frame(overrides: Partial<FrameDefinition> = {}): FrameDefinition {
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
    ...overrides,
  };
}

function corners(result: LayoutResult): Placement[] {
  return result.placements.filter((p) => p.role === "corner");
}

function cornerDest(result: LayoutResult, id: string): Placement["dest"] {
  return req(corners(result).find((p) => p.cornerId === id)).dest;
}

function edgesOn(result: LayoutResult, side: EdgeSide): Placement[] {
  return result.placements.filter((p) => p.role === "edge" && p.side === side);
}

describe("layoutFrame — corners", () => {
  it("places four corner boxes at the outer rect corners", () => {
    const result = layoutFrame(frame(), { width: 400, height: 400 });

    expect(corners(result)).toHaveLength(4);
    expect(cornerDest(result, "tl")).toMatchObject({ x: 0, y: 0, width: 30, height: 30 });
    expect(cornerDest(result, "tr")).toMatchObject({ x: 370, y: 0, width: 30, height: 30 });
    expect(cornerDest(result, "br")).toMatchObject({ x: 370, y: 370 });
    expect(cornerDest(result, "bl")).toMatchObject({ x: 0, y: 370 });
  });

  it("offsets corners inside the margin", () => {
    const result = layoutFrame(frame(), { width: 400, height: 400, margin: 10 });

    expect(result.frameRect).toEqual({ x: 10, y: 10, width: 380, height: 380 });
    expect(cornerDest(result, "tl")).toMatchObject({ x: 10, y: 10 });
  });

  it("drops a disabled corner and does not keep-out that side", () => {
    const result = layoutFrame(
      frame({
        layers: [
          {
            corners: { template: { partId: "corner", size: 30 }, overrides: { tr: null } },
            edges: { all: { partId: "edge", distribution: { kind: "stretch" } } },
          },
        ],
      }),
      { width: 400, height: 400 },
    );

    expect(corners(result)).toHaveLength(3);
    // Top edge keeps clear of tl (30) but not the missing tr → length 400-30 = 370.
    expect(req(edgesOn(result, "top")[0]).dest.width).toBeCloseTo(370);
  });
});

describe("layoutFrame — edge tracks & keep-out", () => {
  it("shortens each side by the abutting corner widths", () => {
    const result = layoutFrame(
      frame({
        layers: [
          {
            corners: { template: { partId: "corner", size: 30 } },
            edges: { all: { partId: "edge", distribution: { kind: "stretch" } } },
          },
        ],
      }),
      { width: 400, height: 300 },
    );

    // Horizontal sides: 400 - 30 - 30 = 340. Vertical sides: 300 - 30 - 30 = 240.
    expect(req(edgesOn(result, "top")[0]).dest).toMatchObject({ x: 30, y: 0, width: 340, height: 20 });
    expect(req(edgesOn(result, "bottom")[0]).dest).toMatchObject({ x: 30, y: 280, width: 340, height: 20 });
    expect(req(edgesOn(result, "left")[0]).dest).toMatchObject({ x: 0, y: 30, width: 20, height: 240 });
    expect(req(edgesOn(result, "right")[0]).dest).toMatchObject({ x: 380, y: 30, width: 20, height: 240 });
  });

  it("tiles a repeated edge to cover the track without gaps", () => {
    const result = layoutFrame(frame(), { width: 400, height: 400 });
    const top = edgesOn(result, "top");
    const last = req(top.at(-1));

    expect(req(top[0]).dest.x).toBeCloseTo(30);
    expect(last.dest.x + last.dest.width).toBeCloseTo(370);
    // Every tile shares the band thickness on its cross axis.
    expect(top.every((t) => t.dest.height === 20)).toBe(true);
  });

  it("adapts tile count to aspect ratio (portrait vs landscape)", () => {
    const portrait = edgesOn(layoutFrame(frame(), { width: 200, height: 600 }), "left");
    const landscape = edgesOn(layoutFrame(frame(), { width: 600, height: 200 }), "left");

    // The long left edge (portrait) gets more tiles than the short one (landscape).
    expect(portrait.length).toBeGreaterThan(landscape.length);
  });

  it("propagates along-track flip to the correct axis per side", () => {
    const result = layoutFrame(
      frame({ layers: [{ edges: { all: { partId: "edge", distribution: { kind: "flip" } } } }] }),
      { width: 400, height: 400 },
    );

    expect(edgesOn(result, "top").every((t) => t.flipX && !t.flipY)).toBe(true);
    expect(edgesOn(result, "left").every((t) => t.flipY && !t.flipX)).toBe(true);
  });
});

describe("layoutFrame — frame geometry", () => {
  it("computes the inner rect from the band thickness", () => {
    const result = layoutFrame(frame(), { width: 400, height: 400 });

    expect(result.innerRect).toEqual({ x: 20, y: 20, width: 360, height: 360 });
  });

  it("emits nothing for a degenerate target", () => {
    const result = layoutFrame(frame(), { width: 0, height: 400 });

    expect(result.placements).toEqual([]);
  });

  it("supports a corner-only frame (no edges)", () => {
    const result = layoutFrame(
      {
        id: "c",
        parts: { corner: part("corner") },
        thickness: 20,
        layers: [{ corners: { template: { partId: "corner", size: 40 } } }],
      },
      { width: 300, height: 300 },
    );

    expect(corners(result)).toHaveLength(4);
    expect(result.placements.filter((p) => p.role === "edge")).toHaveLength(0);
  });

  it("supports an edges-only repeating pattern (no corners)", () => {
    const result = layoutFrame(
      {
        id: "e",
        parts: { edge: part("edge", 40, 20) },
        thickness: 20,
        layers: [{ edges: { all: { partId: "edge", distribution: { kind: "repeat" } } } }],
      },
      { width: 400, height: 400 },
    );

    const top = edgesOn(result, "top");
    const last = req(top.at(-1));

    expect(corners(result)).toHaveLength(0);
    // No corner keep-out → the top track spans the full width.
    expect(req(top[0]).dest.x).toBeCloseTo(0);
    expect(last.dest.x + last.dest.width).toBeCloseTo(400);
  });

  it("places a centered ornament", () => {
    const result = layoutFrame(
      {
        id: "o",
        parts: { medallion: part("medallion", 50, 50) },
        thickness: 20,
        layers: [{ ornaments: [{ partId: "medallion", anchor: "center", size: 50 }] }],
      },
      { width: 400, height: 300 },
    );

    expect(req(result.placements.find((p) => p.role === "ornament")).dest).toMatchObject({
      x: 175,
      y: 125,
      width: 50,
      height: 50,
    });
  });
});
