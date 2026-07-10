import { describe, expect, it } from "vitest";

import { MAX_TILES, resolveDistribution, type TilePlacement, type TrackSpec } from "@/shared/lib/frame-engine";

function req<T>(value: T | undefined): T {
  if (value === undefined) {
    throw new Error("expected a value");
  }

  return value;
}

function track(partial: Partial<TrackSpec> = {}): TrackSpec {
  return { length: 300, tile: 50, spacing: 0, align: "center", ...partial };
}

/** Total length covered by the tiles (offset span from first tile start to last tile end). */
function coverage(tiles: TilePlacement[]): number {
  if (tiles.length === 0) {
    return 0;
  }

  const first = req(tiles[0]);
  const last = req(tiles.at(-1));

  return last.offset + last.length - first.offset;
}

describe("resolveDistribution", () => {
  it("returns nothing for a degenerate track", () => {
    expect(resolveDistribution(track({ length: 0 }), { kind: "repeat" })).toEqual([]);
    expect(resolveDistribution(track({ tile: 0 }), { kind: "repeat" })).toEqual([]);
  });

  it("stretch emits a single full-length tile", () => {
    const tiles = resolveDistribution(track(), { kind: "stretch" });

    expect(tiles).toHaveLength(1);
    expect(tiles[0]).toMatchObject({ offset: 0, length: 300, flip: false });
  });

  it("repeat (scale) divides the track evenly and fully covers it", () => {
    const tiles = resolveDistribution(track({ length: 320, tile: 50 }), { kind: "repeat" });

    // 320/50 = 6.4 → rounds to 6 tiles of 53.33.
    expect(tiles).toHaveLength(6);
    expect(coverage(tiles)).toBeCloseTo(320);

    for (const t of tiles) {
      expect(t.length).toBeCloseTo(320 / 6);
    }
  });

  it("repeat (gap) keeps natural tiles and leaves the remainder as slack", () => {
    const tiles = resolveDistribution(track({ length: 320, tile: 50, align: "start" }), {
      kind: "repeat",
      leftover: "gap",
    });

    // floor(320/50) = 6 natural tiles, packed from the start.
    expect(tiles).toHaveLength(6);
    expect(tiles.every((t) => t.length === 50)).toBe(true);
    expect(req(tiles[0]).offset).toBe(0);
  });

  it("repeat (clip) crops the final tile to fit exactly", () => {
    const tiles = resolveDistribution(track({ length: 320, tile: 50 }), { kind: "repeat", leftover: "clip" });

    // ceil(320/50) = 7 tiles; last is cropped to 20px (0.4 of natural).
    expect(tiles).toHaveLength(7);

    const last = req(tiles.at(-1));

    expect(last.length).toBeCloseTo(20);
    expect(last.crop?.end).toBeCloseTo(0.4);
  });

  it("mirror uses an odd tile count and flips alternate tiles (ends unflipped)", () => {
    const tiles = resolveDistribution(track({ length: 300, tile: 50 }), { kind: "mirror" });

    expect(tiles.length % 2).toBe(1);
    expect(req(tiles[0]).flip).toBe(false);
    expect(req(tiles.at(-1)).flip).toBe(false);
    expect(req(tiles[1]).flip).toBe(true);
    expect(coverage(tiles)).toBeCloseTo(300);
  });

  it("flip reverses every tile along the track", () => {
    const tiles = resolveDistribution(track(), { kind: "flip" });

    expect(tiles.every((t) => t.flip)).toBe(true);
  });

  it("center places natural tiles centered with equal margins", () => {
    const tiles = resolveDistribution(track({ length: 320, tile: 50 }), { kind: "center" });

    // floor(320/50) = 6 tiles → used 300, margin 10 each side.
    expect(tiles).toHaveLength(6);
    expect(req(tiles[0]).offset).toBeCloseTo(10);
    expect(coverage(tiles)).toBeCloseTo(300);
  });

  it("center honours an explicit count", () => {
    const tiles = resolveDistribution(track({ length: 300, tile: 50 }), { kind: "center", count: 3 });

    expect(tiles).toHaveLength(3);
  });

  it("space-between anchors both ends flush and spreads gaps between", () => {
    const tiles = resolveDistribution(track({ length: 320, tile: 50 }), { kind: "space-between" });
    const last = req(tiles.at(-1));

    expect(tiles).toHaveLength(6);
    expect(req(tiles[0]).offset).toBeCloseTo(0);
    expect(last.offset + last.length).toBeCloseTo(320);
    expect(tiles.every((t) => t.length === 50)).toBe(true);
  });

  it("space-around gives each tile a symmetric half-gap", () => {
    const tiles = resolveDistribution(track({ length: 330, tile: 50 }), { kind: "space-around" });

    expect(tiles).toHaveLength(6);

    const halfGap = req(tiles[0]).offset;
    const last = req(tiles.at(-1));

    expect(halfGap).toBeGreaterThan(0);
    // Gap before the first tile equals gap after the last.
    expect(330 - (last.offset + last.length)).toBeCloseTo(halfGap);
  });

  it("space-evenly makes end gaps equal to inter-tile gaps", () => {
    const tiles = resolveDistribution(track({ length: 350, tile: 50 }), { kind: "space-evenly" });

    expect(tiles.length).toBeGreaterThanOrEqual(1);

    const first = req(tiles[0]);
    const leadGap = first.offset;
    const interGap = tiles.length > 1 ? req(tiles[1]).offset - (first.offset + first.length) : leadGap;

    expect(leadGap).toBeCloseTo(interGap);
  });

  it("auto-fit scales within budget, else falls back to space-between", () => {
    // 305/50 = 6.1 → n=6, scaled tile 50.83, distortion 1.6% ≤ 15% → scaled.
    const scaled = resolveDistribution(track({ length: 305, tile: 50 }), { kind: "auto-fit" });

    expect(scaled).toHaveLength(6);
    expect(coverage(scaled)).toBeCloseTo(305);

    // Tight budget forces the gap fallback (natural tiles, ends flush).
    const gapped = resolveDistribution(track({ length: 305, tile: 50 }), { kind: "auto-fit", distortionBudget: 0.001 });
    const last = req(gapped.at(-1));

    expect(gapped.every((t) => t.length === 50)).toBe(true);
    expect(last.offset + last.length).toBeCloseTo(305);
  });

  it("caps tile count on an extreme size ratio", () => {
    const tiles = resolveDistribution(track({ length: 1_000_000, tile: 1 }), { kind: "repeat", leftover: "gap" });

    expect(tiles.length).toBeLessThanOrEqual(MAX_TILES);
  });

  it("falls back to a stretched tile when a strategy places nothing but there is room", () => {
    // center of a track too short for even one natural tile → empty → global fallback stretches one.
    const tiles = resolveDistribution(track({ length: 30, tile: 50 }), { kind: "center" });

    expect(tiles).toHaveLength(1);
    expect(tiles[0]).toMatchObject({ offset: 0, length: 30 });
  });
});
