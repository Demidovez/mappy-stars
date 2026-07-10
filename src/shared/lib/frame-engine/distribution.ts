import type { DistributionKind, DistributionStrategy } from "./types";

/** A 1-D segment along one edge that a strategy must fill. Cross-axis (thickness) is handled by layout. */
export interface TrackSpec {
  align: "center" | "end" | "start";
  /** Available length along the edge, px (already net of corner keep-out). */
  length: number;
  /** Minimum gap between tiles, px. */
  spacing: number;
  /** Natural tile length along the edge, px. */
  tile: number;
}

/** One tile placed along the 1-D track. */
export interface TilePlacement {
  /** Flip the tile along the track axis. */
  flip: boolean;
  /** Tile length along the track, px. */
  length: number;
  /** Offset of the tile start from the track start, px. */
  offset: number;
  /** Fraction (0..1) of the natural tile actually shown — set only for a cropped end tile. */
  crop?: { end: number; start: number };
}

/** Hard cap so a tiny motif on a huge poster can't emit an unbounded number of tiles. */
export const MAX_TILES = 512;

type StrategyFn = (track: TrackSpec, strategy: DistributionStrategy) => TilePlacement[];

function range(n: number): number[] {
  return Array.from({ length: Math.max(0, n) }, (_, i) => i);
}

function even(track: TrackSpec, n: number, flipOdd = false): TilePlacement[] {
  const count = Math.max(1, Math.min(MAX_TILES, n));
  const len = track.length / count;

  return range(count).map((i) => ({ offset: i * len, length: len, flip: flipOdd && i % 2 === 1 }));
}

/** n natural-size tiles packed per `align`; leftover stays as a single gap. */
function packed(track: TrackSpec, n: number): TilePlacement[] {
  const count = Math.max(0, Math.min(MAX_TILES, n));

  if (count === 0) {
    return [];
  }

  const used = count * track.tile;
  const slack = Math.max(0, track.length - used);
  const start = track.align === "center" ? slack / 2 : track.align === "end" ? slack : 0;

  return range(count).map((i) => ({ offset: start + i * track.tile, length: track.tile, flip: false }));
}

const stretch: StrategyFn = (track) => [{ offset: 0, length: track.length, flip: false }];

/** Even division at (near) natural size, absorbing the remainder by a small uniform scale. */
const repeat: StrategyFn = (track, strategy) => {
  const leftover = strategy.kind === "repeat" ? (strategy.leftover ?? "scale") : "scale";
  const ideal = track.length / track.tile;

  if (leftover === "gap") {
    return packed(track, Math.floor(ideal));
  }

  if (leftover === "clip") {
    const n = Math.min(MAX_TILES, Math.max(1, Math.ceil(ideal)));
    const out: TilePlacement[] = [];

    for (let i = 0; i < n; i += 1) {
      const offset = i * track.tile;
      const remain = track.length - offset;

      if (remain <= 0) {
        break;
      }

      const length = Math.min(track.tile, remain);
      const crop = length < track.tile ? { start: 0, end: length / track.tile } : undefined;

      out.push({ offset, length, flip: false, crop });
    }

    return out;
  }

  return even(track, Math.round(ideal));
};

/**
 * Natural-size tiles, alternately flipped so every junction meets the same source column, plus one small
 * mirrored pair in the centre that absorbs the leftover span. An odd tile count keeps both strip ends
 * unflipped so they match the corners. The centre pair shows the same band portion twice (once flipped),
 * so both its outer edges present the junction column and it stays invisible to the alternation. This
 * mirrors the legacy 9-slice `tile-mirror` piece sequence exactly (for visual parity), expressed in px
 * offsets plus a `crop` fraction of the natural tile.
 */
const mirror: StrategyFn = (track) => {
  let n = Math.min(MAX_TILES, Math.floor(track.length / track.tile));

  if (n % 2 === 0) {
    n -= 1;
  }

  if (n < 1) {
    // Strip shorter than one natural tile: a single squeezed tile is the only option.
    return [{ offset: 0, length: track.length, flip: false }];
  }

  const pairSpan = (track.length - n * track.tile) / 2;
  const tilesBeforePair = Math.ceil(n / 2);
  const out: TilePlacement[] = [];

  let offset = 0;

  for (let i = 0; i < n; i += 1) {
    out.push({ offset, length: track.tile, flip: i % 2 === 1 });
    offset += track.tile;

    if (i === tilesBeforePair - 1 && pairSpan > 0.01) {
      const pairFrac = pairSpan / track.tile;
      // An unflipped tile ends on the band END column, a flipped one on the band START column; the pair
      // continues from whichever column the previous tile ended on.
      const prevEndsAtBandEnd = i % 2 === 0;
      const cropStart = prevEndsAtBandEnd ? 1 - pairFrac : 0;
      const crop = { start: cropStart, end: cropStart + pairFrac };

      out.push({ offset, length: pairSpan, flip: prevEndsAtBandEnd, crop });
      offset += pairSpan;
      out.push({ offset, length: pairSpan, flip: !prevEndsAtBandEnd, crop });
      offset += pairSpan;
    }
  }

  return out;
};

/** Even division where every tile is flipped along-track (uniform reversed direction). */
const flip: StrategyFn = (track) =>
  even(track, Math.round(track.length / track.tile)).map((t) => ({ ...t, flip: true }));

const center: StrategyFn = (track, strategy) => {
  const explicit = strategy.kind === "center" ? strategy.count : undefined;
  const n = explicit ?? Math.floor(track.length / track.tile);

  if (n <= 0) {
    return [];
  }

  const used = Math.min(MAX_TILES, n) * track.tile;
  const start = Math.max(0, (track.length - used) / 2);

  return range(Math.min(MAX_TILES, n)).map((i) => ({
    offset: start + i * track.tile,
    length: track.tile,
    flip: false,
  }));
};

/** Largest tile count whose natural tiles plus a minimum gap still fit the track. */
function fitCount(track: TrackSpec): number {
  const gap = Math.max(0, track.spacing);

  return Math.min(MAX_TILES, Math.floor((track.length + gap) / (track.tile + gap)));
}

const spaceBetween: StrategyFn = (track, strategy) => {
  const n = fitCount(track);

  if (n < 2) {
    return center(track, strategy);
  }

  const gap = (track.length - n * track.tile) / (n - 1);

  return range(n).map((i) => ({ offset: i * (track.tile + gap), length: track.tile, flip: false }));
};

const spaceAround: StrategyFn = (track, strategy) => {
  const n = fitCount(track);

  if (n < 1) {
    return center(track, strategy);
  }

  const gap = (track.length - n * track.tile) / n;

  return range(n).map((i) => ({ offset: gap / 2 + i * (track.tile + gap), length: track.tile, flip: false }));
};

const spaceEvenly: StrategyFn = (track, strategy) => {
  const n = fitCount(track);

  if (n < 1) {
    return center(track, strategy);
  }

  const gap = (track.length - n * track.tile) / (n + 1);

  return range(n).map((i) => ({ offset: gap + i * (track.tile + gap), length: track.tile, flip: false }));
};

/** Round to the nearest count; if the required scale stays within budget, scale — else fall back to gaps. */
const autoFit: StrategyFn = (track, strategy) => {
  const budget = (strategy.kind === "auto-fit" ? strategy.distortionBudget : undefined) ?? 0.15;
  const n = Math.max(1, Math.round(track.length / track.tile));
  const scaled = track.length / n;
  const distortion = Math.abs(scaled - track.tile) / track.tile;

  if (distortion <= budget) {
    return even(track, n);
  }

  return spaceBetween(track, strategy);
};

const registry = new Map<DistributionKind, StrategyFn>([
  ["stretch", stretch],
  ["repeat", repeat],
  ["mirror", mirror],
  ["flip", flip],
  ["center", center],
  ["space-between", spaceBetween],
  ["space-around", spaceAround],
  ["space-evenly", spaceEvenly],
  ["auto-fit", autoFit],
]);

/** Register (or replace) a distribution strategy — the extensibility seam (§10). */
export function registerStrategy(kind: DistributionKind, fn: StrategyFn): void {
  registry.set(kind, fn);
}

export function hasStrategy(kind: DistributionKind): boolean {
  return registry.has(kind);
}

/**
 * Resolve a distribution strategy into tile placements. Applies the global fallback rule (§5): a
 * degenerate track yields nothing; a track that a strategy cannot fill falls back to a single
 * stretched tile so an edge is never silently blank when there is room for it.
 */
export function resolveDistribution(track: TrackSpec, strategy: DistributionStrategy): TilePlacement[] {
  if (track.length <= 0 || track.tile <= 0) {
    return [];
  }

  const fn = registry.get(strategy.kind) ?? stretch;
  const placed = fn(track, strategy);

  if (placed.length === 0) {
    return [{ offset: 0, length: track.length, flip: false }];
  }

  return placed.length > MAX_TILES ? placed.slice(0, MAX_TILES) : placed;
}
