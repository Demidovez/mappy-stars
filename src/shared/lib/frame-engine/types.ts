import type { Inset, Length, Rect, Vec2 } from "./geometry";

// ---------------------------------------------------------------------------
// Shared vocabulary
// ---------------------------------------------------------------------------

export type CornerId = "bl" | "br" | "tl" | "tr";
export type EdgeSide = "bottom" | "left" | "right" | "top";

export type Anchor =
  | "bottom-mid"
  | "center"
  | "left-mid"
  | "right-mid"
  | "top-mid"
  | CornerId
  | { nx: number; ny: number };

/** Paint applied to a part; any field may be inherited from an enclosing layer/frame. */
export interface Paint {
  fill?: string;
  opacity?: number;
  stroke?: string;
  strokeWidth?: number;
}

/** Desired render size of a part. `"auto"` derives from the frame thickness. */
export type SizeSpec = "auto" | number | { height: Length; width: Length };

/** How a layer is masked against the frame band. */
export type ClipMode = "band" | "inner" | "none";

/** Flip flags along each axis. */
export interface Flip {
  x: boolean;
  y: boolean;
}

// ---------------------------------------------------------------------------
// Distribution strategies (edge modes) — §5
// ---------------------------------------------------------------------------

export type DistributionKind =
  | "auto-fit"
  | "center"
  | "flip"
  | "mirror"
  | "repeat"
  | "space-around"
  | "space-between"
  | "space-evenly"
  | "stretch";

export type DistributionStrategy =
  | { kind: "auto-fit"; distortionBudget?: number }
  | { kind: "center"; count?: number }
  | { kind: "flip" }
  | { kind: "mirror" }
  | { kind: "repeat"; leftover?: "clip" | "gap" | "scale" }
  | { kind: "space-around" }
  | { kind: "space-between" }
  | { kind: "space-evenly" }
  | { kind: "stretch" };

// ---------------------------------------------------------------------------
// Part assets — §2
// ---------------------------------------------------------------------------

export type PartSource =
  | { id: string; kind: "builtin" }
  | { kind: "inline"; svg: string }
  | { kind: "user"; userImageId: string };

/**
 * A reusable graphic. `size` is the intrinsic (viewBox) size in source units — required so the
 * layout engine can compute natural tile lengths synchronously without loading the SVG. `sourceWindow`
 * selects a sub-rectangle of the source (used by the 9-slice adapter, where four parts share one SVG).
 */
export interface PartAsset {
  id: string;
  size: { height: number; width: number };
  source: PartSource;
  sourceWindow?: Rect;
}

// ---------------------------------------------------------------------------
// Authoring layer: FrameDefinition — §2
// ---------------------------------------------------------------------------

export interface CornerSpec {
  partId: string;
  flip?: Flip;
  offset?: Vec2;
  paint?: Paint;
  rotation?: number;
  size?: SizeSpec;
}

export interface CornersDefinition {
  deriveBy?: "mirror" | "none" | "rotate";
  /** Per-corner overrides; `null` disables that corner. An override is used verbatim (no auto-derive). */
  overrides?: Partial<Record<CornerId, CornerSpec | null>>;
  /** Applied to all four corners; the other three are derived per {@link CornersDefinition.deriveBy}. */
  template?: CornerSpec;
}

export interface EdgeSpec {
  partId: string;
  align?: "center" | "end" | "start";
  distribution?: DistributionStrategy;
  paint?: Paint;
  spacing?: number;
  thickness?: Length;
}

export interface EdgesDefinition {
  /** Applied to every side unless a per-side entry overrides it. `null` disables that side. */
  all?: EdgeSpec;
  bottom?: EdgeSpec | null;
  left?: EdgeSpec | null;
  right?: EdgeSpec | null;
  top?: EdgeSpec | null;
}

export interface AnchoredDefinition {
  anchor: Anchor;
  partId: string;
  flip?: Flip;
  offset?: Vec2;
  paint?: Paint;
  rotation?: number;
  size?: SizeSpec;
}

export interface FrameLayerDefinition {
  clip?: ClipMode;
  corners?: CornersDefinition;
  edges?: EdgesDefinition;
  ornaments?: AnchoredDefinition[];
  paint?: Paint;
}

export interface FrameDefinition {
  id: string;
  layers: FrameLayerDefinition[];
  parts: Record<string, PartAsset>;
  margin?: Inset | number;
  meta?: { labelKey?: string };
  paint?: Paint;
  thickness?: Length;
}

// ---------------------------------------------------------------------------
// Normalized IR: FramePlan — §3
// ---------------------------------------------------------------------------

export interface AnchoredPart {
  anchor: Anchor;
  flip: Flip;
  offset: Vec2;
  partId: string;
  role: "corner" | "ornament";
  rotation: number;
  size: SizeSpec;
  cornerId?: CornerId;
  paint?: Paint;
}

export interface EdgeTrack {
  align: "center" | "end" | "start";
  distribution: DistributionStrategy;
  partId: string;
  side: EdgeSide;
  spacing: number;
  thickness: Length;
  paint?: Paint;
}

export interface PlanLayer {
  anchors: AnchoredPart[];
  clip: ClipMode;
  tracks: EdgeTrack[];
}

export interface FramePlan {
  id: string;
  layers: PlanLayer[];
  margin: Inset;
  paint: Paint;
  parts: Record<string, PartAsset>;
  thickness: Length;
}

// ---------------------------------------------------------------------------
// Layout output: LayoutResult — §6
// ---------------------------------------------------------------------------

export interface Placement {
  dest: Rect;
  flipX: boolean;
  flipY: boolean;
  paint: Paint;
  partId: string;
  role: "corner" | "edge" | "ornament";
  /** Degrees, applied about the dest centre. */
  rotation: number;
  /** Window of the source drawn into `dest`, in source units. */
  source: Rect;
  z: number;
  cornerId?: CornerId;
  side?: EdgeSide;
}

export interface LayoutInput {
  height: number;
  width: number;
  margin?: Inset | number;
  spacing?: number;
  thickness?: Length;
}

export interface LayoutResult {
  frameRect: Rect;
  height: number;
  innerRect: Rect;
  placements: Placement[];
  width: number;
}
