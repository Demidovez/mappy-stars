import { type EditorElement, type EditorProject } from "@/entities/project";

/** Authoritative current view (mutated synchronously by pointer/wheel handlers; state mirrors it for renders). */
export interface ViewState {
  panX: number;
  panY: number;
  zoom: number;
}

export interface DragState {
  /** Poster-space positions when the gesture started. */
  initialPositions: Record<string, { x: number; y: number }>;
  /** Unlocked elements that move together (includes primary). */
  memberIds: readonly string[];
  offsetX: number;
  offsetY: number;
  /** Element under the pointer (snap + drag leader). */
  primaryId: string;
}

export interface StarMapResizeGesture {
  elementId: string;
  resizeMode: "coordinates" | "date" | "divider" | "image" | "star-map-circle" | "star-map-rect" | "text";
  rotationDeg: number;
  startHeight: number;
  startPointerPoster: { x: number; y: number };
  startWidth: number;
  /** Poster-space layout top-left at gesture start; used for free resize without aspect lock (image or star-map). */
  imageAnchorPosterX?: number;
  imageAnchorPosterY?: number;
  /** Poster-space pointer origin for picking the next Shift axis after Shift is released. */
  oneAxisIntentOriginPoster?: { x: number; y: number };
  /** Dominant poster-space drag axis while Shift is held in the current segment. */
  oneAxisLock?: "height" | "width";
  shiftHeldPreviously?: boolean;
  /** Element size + pointer when the current Shift segment started. */
  shiftSegment?: {
    height: number;
    pointerPoster: { x: number; y: number };
    width: number;
  };
  startFontSize?: number;
}

export type ResizeMetrics = {
  dh: number;
  dw: number;
  lockAspect: boolean;
  maxDim: number;
  minSide: number;
  /** When Shift constrains one axis, deltas are relative to the active Shift segment. */
  segmentStart?: { height: number; width: number };
};

export interface AlignmentGuides {
  horizontalY: null | number;
  verticalX: null | number;
}

export interface ViewportPanDrag {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startPanX: number;
  startPanY: number;
}

export interface MarqueePointerSession {
  active: boolean;
  additive: boolean;
  pointerId: number;
  root: "stage" | "viewport";
  startClientX: number;
  startClientY: number;
}

export interface CanvasStageProps {
  isAuthenticated: boolean;
  project: EditorProject;
  selectedElementIds: readonly string[];
  canRedo?: boolean;
  canUndo?: boolean;
  guestToken?: null | string;
  /** Undo/redo in the bottom floating HUD; hidden when false. */
  historyHudVisible?: boolean;
  /** Mobile layout: touch gestures and pan-over-marquee routing. */
  isMobile?: boolean;
  /** Layer being reordered in the tree; only this layer uses preview depth in 3D mode. */
  layerOrderDragActiveId?: null | string;
  /** Rotate the poster horizontally and separate layers in Z while reordering in the left panel. */
  layerOrderDragPreview?: boolean;
  /** While reordering layers in the tree, draw stack using this order (null = project.config.elements). */
  layerOrderPreviewElements?: null | readonly EditorElement[];
  revealCanvasSelectionRequest?: null | { elementId: string; requestId: number };
  /** Extra bottom offset for zoom HUD (e.g. above mobile bottom nav). */
  zoomHudBottomOffsetClassName?: string;
  onMarqueeSelect: (
    elementIds: readonly string[],
    additive: boolean,
    /** Selection at marquee start; required for correct additive live preview. */
    additiveMergeBase?: null | readonly string[],
  ) => void;
  onMoveElements: (moves: ReadonlyArray<{ elementId: string; x: number; y: number }>) => void;
  onRemoveSelected: () => void;
  onSelect: (elementId: null | string, additive?: boolean) => void;
  /** Live resize on canvas (not recorded per-frame in undo; use move-gesture snapshot). */
  onStarMapResize: (elementId: string, patch: Partial<EditorElement>) => void;
  /**
   * Pointer released or drag ended. `scheduleAutosave === false` when the pointer
   * leaves the stage (debounce must not restart).
   */
  onCanvasElementDragEnd?: (scheduleAutosave: boolean) => void;
  /** Pointer went down on a draggable layer (before the first move). */
  onCanvasElementDragStart?: () => void;
  /** Called once when the user starts dragging an element (for undo grouping). */
  onMoveGestureStart?: () => void;
  onRedo?: () => void;
  /** Pan the canvas to a layer after it was selected from the layer list. */
  onRevealCanvasSelectionRequestHandled?: () => void;
  /** After pointer-up commit; e.g. flag server star-map raster refresh after save. */
  onStarMapResizeGestureEnd?: () => void;
  onUndo?: () => void;
}
