import { toInset } from "./geometry";

import type {
  AnchoredDefinition,
  AnchoredPart,
  CornerId,
  CornersDefinition,
  CornerSpec,
  DistributionStrategy,
  EdgesDefinition,
  EdgeSide,
  EdgeSpec,
  EdgeTrack,
  Flip,
  FrameDefinition,
  FrameLayerDefinition,
  FramePlan,
  PlanLayer,
} from "./types";

const CORNER_IDS: readonly CornerId[] = ["tl", "tr", "br", "bl"];
const EDGE_SIDES: readonly EdgeSide[] = ["top", "right", "bottom", "left"];

/** How the three non-template corners are reflected from the top-left template. */
const CORNER_MIRROR: Record<CornerId, Flip> = {
  tl: { x: false, y: false },
  tr: { x: true, y: false },
  br: { x: true, y: true },
  bl: { x: false, y: true },
};

const DEFAULT_DISTRIBUTION: DistributionStrategy = { kind: "stretch" };

function xor(a: boolean, b: boolean): boolean {
  return a !== b;
}

function combineFlip(base: Flip | undefined, mirror: Flip): Flip {
  return { x: xor(base?.x ?? false, mirror.x), y: xor(base?.y ?? false, mirror.y) };
}

function cornerAnchoredPart(cornerId: CornerId, spec: CornerSpec, derived: boolean): AnchoredPart {
  const mirror = derived ? CORNER_MIRROR[cornerId] : { x: false, y: false };

  return {
    partId: spec.partId,
    anchor: cornerId,
    size: spec.size ?? "auto",
    rotation: spec.rotation ?? 0,
    offset: spec.offset ?? { x: 0, y: 0 },
    flip: combineFlip(spec.flip, mirror),
    paint: spec.paint,
    role: "corner",
    cornerId,
  };
}

/** Expand a {@link CornersDefinition} into up to four anchored corner parts (disabled corners dropped). */
function normalizeCorners(corners: CornersDefinition | undefined): AnchoredPart[] {
  if (!corners) {
    return [];
  }

  const deriveBy = corners.deriveBy ?? "mirror";
  const out: AnchoredPart[] = [];

  for (const cornerId of CORNER_IDS) {
    const override = corners.overrides?.[cornerId];

    if (override === null) {
      // Explicitly disabled.
      continue;
    }

    if (override) {
      // Explicit corner: used verbatim, never auto-mirrored.
      out.push(cornerAnchoredPart(cornerId, override, false));
      continue;
    }

    if (corners.template) {
      const derived = deriveBy === "mirror" && cornerId !== "tl";

      out.push(cornerAnchoredPart(cornerId, corners.template, derived));
    }
  }

  return out;
}

function edgeSpecForSide(edges: EdgesDefinition, side: EdgeSide): EdgeSpec | null {
  const perSide = edges[side];

  if (perSide === null) {
    return null;
  }

  return perSide ?? edges.all ?? null;
}

function normalizeEdgeTrack(side: EdgeSide, spec: EdgeSpec): EdgeTrack {
  return {
    partId: spec.partId,
    side,
    distribution: spec.distribution ?? DEFAULT_DISTRIBUTION,
    thickness: spec.thickness ?? "auto",
    align: spec.align ?? "center",
    spacing: spec.spacing ?? 0,
    paint: spec.paint,
  };
}

function normalizeEdges(edges: EdgesDefinition | undefined): EdgeTrack[] {
  if (!edges) {
    return [];
  }

  const out: EdgeTrack[] = [];

  for (const side of EDGE_SIDES) {
    const spec = edgeSpecForSide(edges, side);

    if (spec) {
      out.push(normalizeEdgeTrack(side, spec));
    }
  }

  return out;
}

function normalizeOrnament(def: AnchoredDefinition): AnchoredPart {
  return {
    partId: def.partId,
    anchor: def.anchor,
    size: def.size ?? "auto",
    rotation: def.rotation ?? 0,
    offset: def.offset ?? { x: 0, y: 0 },
    flip: def.flip ?? { x: false, y: false },
    paint: def.paint,
    role: "ornament",
  };
}

function normalizeLayer(layer: FrameLayerDefinition): PlanLayer {
  return {
    anchors: [...normalizeCorners(layer.corners), ...(layer.ornaments ?? []).map(normalizeOrnament)],
    tracks: normalizeEdges(layer.edges),
    clip: layer.clip ?? "none",
  };
}

/**
 * Compile a {@link FrameDefinition} (ergonomic authoring model) into a {@link FramePlan} (the uniform
 * two-primitive IR the layout engine consumes). Pure and synchronous — memoize by definition hash upstream.
 */
export function normalizeFrame(def: FrameDefinition): FramePlan {
  return {
    id: def.id,
    parts: def.parts,
    layers: def.layers.map(normalizeLayer),
    margin: toInset(def.margin),
    thickness: def.thickness ?? "auto",
    paint: def.paint ?? {},
  };
}
