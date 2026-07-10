import { resolveDistribution } from "./distribution";
import { insetRect, resolveLength, toInset } from "./geometry";
import { normalizeFrame } from "./normalize";

import type { TilePlacement, TrackSpec } from "./distribution";
import type { Rect } from "./geometry";
import type {
  AnchoredPart,
  CornerId,
  EdgeSide,
  EdgeTrack,
  FrameDefinition,
  FramePlan,
  LayoutInput,
  LayoutResult,
  Paint,
  PartAsset,
  Placement,
  PlanLayer,
  SizeSpec,
} from "./types";

/** Band thickness when nothing else is specified: a fraction of the shorter outer side. */
const DEFAULT_THICKNESS_RATIO = 0.08;

interface ResolvedContext {
  minSide: number;
  outer: Rect;
  thicknessPx: number;
}

function mergePaint(...layers: Array<Paint | undefined>): Paint {
  const out: Paint = {};

  for (const layer of layers) {
    if (!layer) {
      continue;
    }

    if (layer.fill !== undefined) {
      out.fill = layer.fill;
    }

    if (layer.stroke !== undefined) {
      out.stroke = layer.stroke;
    }

    if (layer.strokeWidth !== undefined) {
      out.strokeWidth = layer.strokeWidth;
    }

    if (layer.opacity !== undefined) {
      out.opacity = layer.opacity;
    }
  }

  return out;
}

function partNaturalSize(part: PartAsset): { height: number; width: number } {
  if (part.sourceWindow) {
    return { width: part.sourceWindow.width, height: part.sourceWindow.height };
  }

  return part.size;
}

function partSourceWindow(part: PartAsset): Rect {
  return part.sourceWindow ?? { x: 0, y: 0, width: part.size.width, height: part.size.height };
}

/** Resolve a {@link SizeSpec} to a px box. `"auto"` yields a square of the band thickness. */
function resolveSize(size: SizeSpec, ctx: ResolvedContext): { height: number; width: number } {
  if (size === "auto") {
    return { width: ctx.thicknessPx, height: ctx.thicknessPx };
  }

  if (typeof size === "number") {
    return { width: size, height: size };
  }

  return {
    width: resolveLength(size.width, ctx.minSide, ctx.thicknessPx),
    height: resolveLength(size.height, ctx.minSide, ctx.thicknessPx),
  };
}

function cornerOrigin(cornerId: CornerId, outer: Rect, w: number, h: number): { x: number; y: number } {
  const right = outer.x + outer.width - w;
  const bottom = outer.y + outer.height - h;

  switch (cornerId) {
    case "tl":
      return { x: outer.x, y: outer.y };
    case "tr":
      return { x: right, y: outer.y };
    case "br":
      return { x: right, y: bottom };
    case "bl":
      return { x: outer.x, y: bottom };
  }
}

function anchorOrigin(part: AnchoredPart, outer: Rect, w: number, h: number): { x: number; y: number } {
  const cx = outer.x + (outer.width - w) / 2;
  const cy = outer.y + (outer.height - h) / 2;
  const right = outer.x + outer.width - w;
  const bottom = outer.y + outer.height - h;
  const anchor = part.anchor;

  if (typeof anchor === "object") {
    return { x: outer.x + anchor.nx * outer.width - w / 2, y: outer.y + anchor.ny * outer.height - h / 2 };
  }

  switch (anchor) {
    case "tl":
      return { x: outer.x, y: outer.y };
    case "tr":
      return { x: right, y: outer.y };
    case "br":
      return { x: right, y: bottom };
    case "bl":
      return { x: outer.x, y: bottom };
    case "top-mid":
      return { x: cx, y: outer.y };
    case "bottom-mid":
      return { x: cx, y: bottom };
    case "left-mid":
      return { x: outer.x, y: cy };
    case "right-mid":
      return { x: right, y: cy };
    case "center":
      return { x: cx, y: cy };
  }
}

/** Corner keep-out widths/heights for the four sides, keyed by which corner box abuts each end. */
type CornerBoxes = Partial<Record<CornerId, { height: number; width: number }>>;

function keepClearFor(side: EdgeSide, boxes: CornerBoxes): { end: number; start: number } {
  switch (side) {
    case "top":
      return { start: boxes.tl?.width ?? 0, end: boxes.tr?.width ?? 0 };
    case "bottom":
      return { start: boxes.bl?.width ?? 0, end: boxes.br?.width ?? 0 };
    case "left":
      return { start: boxes.tl?.height ?? 0, end: boxes.bl?.height ?? 0 };
    case "right":
      return { start: boxes.tr?.height ?? 0, end: boxes.br?.height ?? 0 };
  }
}

interface SideGeometry {
  /** Track start point along the axis (x for horizontal, y for vertical). */
  axisStart: number;
  /** Fixed cross-axis coordinate of the band. */
  cross: number;
  horizontal: boolean;
  length: number;
  thickness: number;
}

function sideGeometry(
  side: EdgeSide,
  outer: Rect,
  thickness: number,
  keep: { end: number; start: number },
): SideGeometry {
  const horizontal = side === "top" || side === "bottom";
  const spanLength = horizontal ? outer.width : outer.height;
  const length = Math.max(0, spanLength - keep.start - keep.end);

  if (side === "top") {
    return { horizontal, axisStart: outer.x + keep.start, cross: outer.y, length, thickness };
  }

  if (side === "bottom") {
    return {
      horizontal,
      axisStart: outer.x + keep.start,
      cross: outer.y + outer.height - thickness,
      length,
      thickness,
    };
  }

  if (side === "left") {
    return { horizontal, axisStart: outer.y + keep.start, cross: outer.x, length, thickness };
  }

  return { horizontal, axisStart: outer.y + keep.start, cross: outer.x + outer.width - thickness, length, thickness };
}

/** Crop a source window to the fraction of the natural tile a placement shows, along the track axis. */
function croppedSource(base: Rect, horizontal: boolean, crop: TilePlacement["crop"]): Rect {
  if (!crop) {
    return base;
  }

  const span = crop.end - crop.start;

  if (horizontal) {
    return { x: base.x + base.width * crop.start, y: base.y, width: base.width * span, height: base.height };
  }

  return { x: base.x, y: base.y + base.height * crop.start, width: base.width, height: base.height * span };
}

function layoutTrack(
  track: EdgeTrack,
  part: PartAsset,
  ctx: ResolvedContext,
  boxes: CornerBoxes,
  paint: Paint,
  z: number,
): Placement[] {
  const thickness = resolveLength(track.thickness, ctx.minSide, ctx.thicknessPx);
  const keep = keepClearFor(track.side, boxes);
  const geom = sideGeometry(track.side, ctx.outer, thickness, keep);

  if (geom.length <= 0 || thickness <= 0) {
    return [];
  }

  const natural = partNaturalSize(part);

  // Scale the tile so its cross-axis matches the band thickness; the along-track length follows aspect.
  const tileLen = geom.horizontal
    ? natural.width * (thickness / Math.max(1e-6, natural.height))
    : natural.height * (thickness / Math.max(1e-6, natural.width));

  const spec: TrackSpec = { length: geom.length, tile: tileLen, spacing: track.spacing, align: track.align };
  const tiles = resolveDistribution(spec, track.distribution);
  const baseSource = partSourceWindow(part);

  return tiles.map((tile) => {
    const dest: Rect = geom.horizontal
      ? { x: geom.axisStart + tile.offset, y: geom.cross, width: tile.length, height: thickness }
      : { x: geom.cross, y: geom.axisStart + tile.offset, width: thickness, height: tile.length };

    return {
      partId: track.partId,
      dest,
      flipX: geom.horizontal ? tile.flip : false,
      flipY: geom.horizontal ? false : tile.flip,
      rotation: 0,
      source: croppedSource(baseSource, geom.horizontal, tile.crop),
      paint,
      z,
      role: "edge",
      side: track.side,
    };
  });
}

function layoutAnchor(anchor: AnchoredPart, part: PartAsset, ctx: ResolvedContext, paint: Paint, z: number): Placement {
  const box = resolveSize(anchor.size, ctx);

  const origin =
    anchor.role === "corner" && anchor.cornerId
      ? cornerOrigin(anchor.cornerId, ctx.outer, box.width, box.height)
      : anchorOrigin(anchor, ctx.outer, box.width, box.height);

  return {
    partId: anchor.partId,
    dest: { x: origin.x + anchor.offset.x, y: origin.y + anchor.offset.y, width: box.width, height: box.height },
    flipX: anchor.flip.x,
    flipY: anchor.flip.y,
    rotation: anchor.rotation,
    source: partSourceWindow(part),
    paint,
    z,
    role: anchor.role,
    cornerId: anchor.cornerId,
  };
}

function cornerBoxesForLayer(layer: PlanLayer, ctx: ResolvedContext): CornerBoxes {
  const boxes: CornerBoxes = {};

  for (const anchor of layer.anchors) {
    if (anchor.role === "corner" && anchor.cornerId) {
      boxes[anchor.cornerId] = resolveSize(anchor.size, ctx);
    }
  }

  return boxes;
}

/** Lay a {@link FramePlan} out over a target rect, producing concrete {@link Placement}s (pure geometry). */
export function layoutFramePlan(plan: FramePlan, input: LayoutInput): LayoutResult {
  const margin = toInset(input.margin ?? plan.margin);
  const target: Rect = { x: 0, y: 0, width: input.width, height: input.height };
  const outer = insetRect(target, margin);
  const minSide = Math.min(outer.width, outer.height);
  const thicknessPx = resolveLength(input.thickness ?? plan.thickness, minSide, DEFAULT_THICKNESS_RATIO * minSide);
  const ctx: ResolvedContext = { outer, thicknessPx, minSide };
  const placements: Placement[] = [];

  if (outer.width > 0 && outer.height > 0) {
    plan.layers.forEach((layer, layerIndex) => {
      const z = layerIndex;
      const boxes = cornerBoxesForLayer(layer, ctx);

      for (const anchor of layer.anchors) {
        const part = plan.parts[anchor.partId];

        if (!part) {
          continue;
        }

        placements.push(layoutAnchor(anchor, part, ctx, mergePaint(plan.paint, anchor.paint), z));
      }

      for (const track of layer.tracks) {
        const part = plan.parts[track.partId];

        if (!part) {
          continue;
        }

        placements.push(...layoutTrack(track, part, ctx, boxes, mergePaint(plan.paint, track.paint), z));
      }
    });
  }

  return {
    placements,
    frameRect: outer,
    innerRect: insetRect(outer, {
      top: thicknessPx,
      right: thicknessPx,
      bottom: thicknessPx,
      left: thicknessPx,
    }),
    width: input.width,
    height: input.height,
  };
}

/** Convenience: normalize a {@link FrameDefinition} and lay it out in one call. */
export function layoutFrame(def: FrameDefinition, input: LayoutInput): LayoutResult {
  return layoutFramePlan(normalizeFrame(def), input);
}
