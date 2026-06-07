import { Fullscreen, ImageIcon, Loader2Icon, Redo2, Trash2, Undo2 } from "lucide-react";
import Image from "next/image";
import {
  useMemo,
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";

import {
  type CanvasFrameElement,
  type DateElement,
  type DividerElement,
  type CoordinatesElement,
  type EditorElement,
  type EditorProject,
  type ImageElement,
  type StarMapElement,
  type TextElement,
} from "@/entities/project";
import {
  fetchStarMapPreview,
  fetchUserImageBlob,
  getStarMapImage,
  DIVIDER_CANVAS_RESIZE_MIN_HEIGHT_PX,
  DIVIDER_CANVAS_RESIZE_MIN_WIDTH_PX,
  normalizeStarMapConfig,
  patchDividerDimensionsForFreeResizeAnchorTopLeft,
  patchDividerDimensionsResizeFromCenter,
  patchImageDimensionsForFreeResizeAnchorTopLeft,
  patchImageDimensionsForProportionalResize,
  patchStarMapDimensionsForFreeResizeAnchorTopLeft,
  patchStarMapDimensionsForResize,
  starMapGeometryConfigJson,
  starMapPreviewConfigJson,
  type StarMapConfig,
} from "@/shared/api";
import { isPosterBackgroundSimilarToEditorSelectionAccent } from "@/shared/lib/color";
import { formatCoordinatesLabel } from "@/shared/lib/format-coordinates";
import { useLocale } from "@/shared/lib/i18n/use-locale";
import {
  posterBackgroundCssObjectPosition,
  type PosterBackgroundObjectFit,
  type PosterBackgroundObjectPosition,
} from "@/shared/lib/poster-background";
import { bakeStarMapSkeleton } from "@/shared/lib/star-map-bake";
import {
  sortStarMapRingsForDraw,
  starMapRingLineDash,
  starMapRingSelectionPadPoster,
  starMapRingStrokeCenterRadius,
  starMapRingSvgViewBoxString,
} from "@/shared/lib/star-map-ring-geometry";
import { cn } from "@/shared/lib/utils";
import { Button, Slider } from "@/shared/ui";

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 8;
/** User-facing zoom range relative to “fit poster in viewport” (percent). */
const ZOOM_HUD_MIN_PERCENT_OF_FIT = 10;
const ZOOM_HUD_MAX_PERCENT_OF_FIT = 1000;
const ZOOM_WHEEL_SENSITIVITY = 0.002;
const VIEWPORT_PADDING = 48;
/** Mask alpha outside the poster (inside = 1). */
const OUTSIDE_POSTER_MASK_ALPHA = 0.2;
/** Screen-space snap distance (CSS px); converted to poster units via zoom. */
const ALIGN_SNAP_SCREEN_PX = 6;
/** Figma-style alignment guide color (snap to edges / peers). */
const ALIGN_GUIDE_COLOR = "rgba(255, 59, 48, 0.95)";
/** Vertical guide when snapped to poster horizontal midpoint (same threshold as red guides). */
const POSTER_CENTER_GUIDE_COLOR = "rgba(234, 179, 8, 0.92)";
/** Screen-space drag distance before a click becomes a marquee selection. */
const MARQUEE_THRESHOLD_PX = 4;
/** Horizontal poster turn (Y axis) while reordering layers; pairs with per-layer translateZ. */
const LAYER_ORDER_DRAG_PREVIEW_ROTATE_Y_DEG = 45;
/** Poster-space depth between successive stack indices (scaled by zoom for consistent screen depth). */
const LAYER_ORDER_DRAG_Z_STEP_POSTER = 16;
/** Applied to fit zoom during layer reorder so tilted poster (rotateY) stays inside the viewport. */
const LAYER_ORDER_DRAG_FIT_ZOOM_FACTOR = 0.9;

/**
 * Per-layer cast in 3D reorder mode: CSS drop-shadow follows painted pixels (not the layout box),
 * so silhouettes (maps, text) read more like a lifted object than a rectangular ring.
 */
const LAYER_ORDER_DRAG_LAYER_DROP_SHADOW =
  "drop-shadow(0 12px 22px rgba(0, 0, 0, 0.32)) drop-shadow(0 4px 10px rgba(0, 0, 0, 0.22))";

/** Marquee rectangle stroke (Figma-style selection box, default blue). */
const MARQUEE_STROKE = "rgba(33, 152, 237, 0.95)";
const MARQUEE_STROKE_ON_BLUE_POSTER = "rgba(255, 255, 255, 0.95)";
const RESIZE_HANDLE_ELEMENT_TYPES = new Set<EditorElement["type"]>(["star-map", "image", "divider"]);
/** Debounce before GET `/star-map/preview` so rapid config edits coalesce. */
const STAR_MAP_PREVIEW_DEBOUNCE_MS = 500;
/** Poster-space padding between element bounds and the blue selection chrome (inset inside the chrome). */
const DIVIDER_SELECTION_CHROME_PAD_PX = 40;

function selectionChromePadForElement(element: EditorElement): {
  padX: number;
  padY: number;
} {
  if (element.type === "divider") {
    return {
      padX: DIVIDER_SELECTION_CHROME_PAD_PX,
      padY: DIVIDER_SELECTION_CHROME_PAD_PX,
    };
  }

  if (element.type !== "star-map") {
    return { padX: 0, padY: 0 };
  }

  return starMapRingSelectionPadPoster(
    element.width,
    element.height,
    normalizeStarMapConfig(element.config).mapRingFrames,
  );
}

function layerOuterFramePlacementStyle(
  element: EditorElement,
  stackIndex: number,
  zoom: number,
  layerOrderDragPreview: boolean,
  layerOrderDragActiveId: string | null,
  committedVisibleStackIndexById: Map<string, number>,
): CSSProperties {
  const isActiveDragTarget =
    layerOrderDragPreview && layerOrderDragActiveId != null && element.id === layerOrderDragActiveId;

  const depthIndex = isActiveDragTarget ? stackIndex : (committedVisibleStackIndexById.get(element.id) ?? 0);
  const zLiftPx = depthIndex * LAYER_ORDER_DRAG_Z_STEP_POSTER * zoom;

  const layerTransform = layerOrderDragPreview
    ? `translateZ(${zLiftPx}px) rotate(${element.rotation}deg)`
    : `rotate(${element.rotation}deg)`;

  return {
    left: `${element.x * zoom}px`,
    top: `${element.y * zoom}px`,
    width: `${element.width * zoom}px`,
    height: `${element.height * zoom}px`,
    transform: layerTransform,
    transformOrigin: "center",
    ...(layerOrderDragPreview ? { filter: LAYER_ORDER_DRAG_LAYER_DROP_SHADOW } : {}),
  };
}

function posterPointInRotatedElementBounds(px: number, py: number, element: EditorElement): boolean {
  const cx = element.x + element.width / 2;
  const cy = element.y + element.height / 2;
  const dx = px - cx;
  const dy = py - cy;
  const rad = (-element.rotation * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const halfW = element.width / 2;
  const halfH = element.height / 2;

  return lx >= -halfW && lx <= halfW && ly >= -halfH && ly <= halfH;
}

function topmostVisibleElementFromIdSet(
  visibleStack: readonly EditorElement[],
  candidateIds: ReadonlySet<string>,
): EditorElement | null {
  let found: EditorElement | null = null;

  for (const el of visibleStack) {
    if (candidateIds.has(el.id)) {
      found = el;
    }
  }

  return found;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function computeFitZoom(
  viewportWidth: number,
  viewportHeight: number,
  posterWidth: number,
  posterHeight: number,
): number {
  const zw = (viewportWidth - VIEWPORT_PADDING) / posterWidth;
  const zh = (viewportHeight - VIEWPORT_PADDING) / posterHeight;

  return clamp(Math.min(zw, zh), MIN_ZOOM, MAX_ZOOM);
}

function zoomMinForFit(fitZ: number): number {
  return fitZ * (ZOOM_HUD_MIN_PERCENT_OF_FIT / 100);
}

function zoomMaxForFit(fitZ: number): number {
  return fitZ * (ZOOM_HUD_MAX_PERCENT_OF_FIT / 100);
}

function clampZoomToFitHudRange(
  zoomValue: number,
  viewportWidth: number,
  viewportHeight: number,
  posterWidth: number,
  posterHeight: number,
): number {
  if (viewportWidth < 8 || viewportHeight < 8 || posterWidth <= 0 || posterHeight <= 0) {
    return zoomValue;
  }

  const fitZ = computeFitZoom(viewportWidth, viewportHeight, posterWidth, posterHeight);

  if (fitZ <= 1e-12) {
    return zoomValue;
  }

  return clamp(zoomValue, zoomMinForFit(fitZ), zoomMaxForFit(fitZ));
}

function computeFitFromViewportRect(
  rect: DOMRectReadOnly,
  posterWidth: number,
  posterHeight: number,
): { zoom: number; panX: number; panY: number } {
  const nextZoom = computeFitZoom(rect.width, rect.height, posterWidth, posterHeight);

  return {
    zoom: nextZoom,
    panX: (rect.width - posterWidth * nextZoom) / 2,
    panY: (rect.height - posterHeight * nextZoom) / 2,
  };
}

function spaceKeyActivatesCanvasPan(target: EventTarget | null, canvasRoot: HTMLElement | null): boolean {
  if (!target || !(target instanceof HTMLElement)) {
    return false;
  }

  if (target.closest("input, textarea, select, [contenteditable='true']")) {
    return false;
  }

  if (!canvasRoot || !canvasRoot.contains(target)) {
    return false;
  }

  return true;
}

/**
 * Fades element chrome + content to 50% opacity where it extends past the poster
 * (layout coordinates: poster is 0..posterW x 0..posterH in poster space; sizes use layoutZoom).
 */
function posterOverflowMaskStyle(
  layoutZoom: number,
  posterWidth: number,
  posterHeight: number,
  elementX: number,
  elementY: number,
  elementWidth: number,
  elementHeight: number,
): CSSProperties {
  const el = elementX * layoutZoom;
  const et = elementY * layoutZoom;
  const ew = elementWidth * layoutZoom;
  const eh = elementHeight * layoutZoom;
  const W = posterWidth * layoutZoom;
  const H = posterHeight * layoutZoom;
  const x1 = Math.max(0, el);
  const y1 = Math.max(0, et);
  const x2 = Math.min(W, el + ew);
  const y2 = Math.min(H, et + eh);
  const iw = x2 - x1;
  const ih = y2 - y1;
  const clipLeft = x1 - el;
  const clipTop = y1 - et;

  const innerRect =
    iw > 0 && ih > 0
      ? `<rect x="${clipLeft}" y="${clipTop}" width="${iw}" height="${ih}" fill="white" fill-opacity="1"/>`
      : "";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ew}" height="${eh}"><rect width="100%" height="100%" fill="white" fill-opacity="${OUTSIDE_POSTER_MASK_ALPHA}"/>${innerRect}</svg>`;
  const href = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;

  return {
    WebkitMaskImage: href,
    maskImage: href,
    WebkitMaskSize: "100% 100%",
    maskSize: "100% 100%",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "0 0",
    maskPosition: "0 0",
  };
}

interface DragState {
  /** Element under the pointer (snap + drag leader). */
  primaryId: string;
  offsetX: number;
  offsetY: number;
  /** Unlocked elements that move together (includes primary). */
  memberIds: readonly string[];
  /** Poster-space positions when the gesture started. */
  initialPositions: Record<string, { x: number; y: number }>;
}

interface StarMapResizeGesture {
  elementId: string;
  startPointerPoster: { x: number; y: number };
  startWidth: number;
  startHeight: number;
  rotationDeg: number;
  resizeMode: "star-map-circle" | "star-map-rect" | "image" | "divider";
  /** Poster-space layout top-left at gesture start; used for free resize without aspect lock (image or star-map). */
  imageAnchorPosterX?: number;
  imageAnchorPosterY?: number;
}

/** Hold ⌘/Ctrl (or OS key) to lock aspect ratio while dragging the corner resize handle. */
function pointerEventResizeLocksAspectRatio(event: ReactPointerEvent<Element>): boolean {
  if (event.metaKey || event.ctrlKey) {
    return true;
  }

  const native = event.nativeEvent;

  if (native instanceof PointerEvent) {
    if (typeof native.getModifierState === "function") {
      return native.getModifierState("Meta") || native.getModifierState("Control") || native.getModifierState("OS");
    }
  }

  return false;
}

function computeProportionalResizeDimensions(
  startWidth: number,
  startHeight: number,
  dw: number,
  dh: number,
  minSide: number,
  maxDim: number,
): { nextW: number; nextH: number } {
  const ratio = startHeight > 1e-6 ? startWidth / startHeight : 1;
  const delta = (dw + dh) / 2;

  let nextW = startWidth + delta;
  let nextH = nextW / ratio;

  if (nextH > maxDim) {
    nextH = maxDim;
    nextW = nextH * ratio;
  }

  if (nextW > maxDim) {
    nextW = maxDim;
    nextH = nextW / ratio;
  }

  if (nextH < minSide) {
    nextH = minSide;
    nextW = nextH * ratio;
  }

  if (nextW < minSide) {
    nextW = minSide;
    nextH = nextW / ratio;
  }

  return { nextW, nextH };
}

interface AlignmentGuides {
  verticalX: number | null;
  horizontalY: number | null;
}

function buildAlignmentTargets(
  elements: readonly EditorElement[],
  excludeIds: ReadonlySet<string>,
  posterWidth: number,
  posterHeight: number,
): { xs: number[]; ys: number[] } {
  const xs = new Set<number>([0, posterWidth / 2, posterWidth]);
  const ys = new Set<number>([0, posterHeight / 2, posterHeight]);

  for (const el of elements) {
    if (excludeIds.has(el.id) || el.visible === false) {
      continue;
    }

    if (el.type === "canvas-frame") {
      continue;
    }

    xs.add(el.x);
    xs.add(el.x + el.width / 2);
    xs.add(el.x + el.width);
    ys.add(el.y);
    ys.add(el.y + el.height / 2);
    ys.add(el.y + el.height);
  }

  return { xs: [...xs], ys: [...ys] };
}

/**
 * Snap one axis (left / right / center vs targets). Returns poster-space position and guide coordinate.
 */
function snapScalarAxis(
  rawStart: number,
  size: number,
  targets: readonly number[],
  threshold: number,
): { value: number; guide: number | null } {
  let bestDist = threshold;
  let result = rawStart;
  let guide: number | null = null;

  for (const t of targets) {
    const candidates: Array<{ pos: number; dist: number }> = [
      { pos: t, dist: Math.abs(rawStart - t) },
      { pos: t - size, dist: Math.abs(rawStart + size - t) },
      { pos: t - size / 2, dist: Math.abs(rawStart + size / 2 - t) },
    ];

    for (const c of candidates) {
      if (c.dist < bestDist) {
        bestDist = c.dist;
        result = c.pos;
        guide = t;
      }
    }
  }

  return { value: result, guide };
}

/** Axis-aligned bounds of an element in poster space (accounts for rotation). */
function posterAabbForElement(element: EditorElement): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  const el = element;
  const rad = (el.rotation * Math.PI) / 180;
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const hw = el.width / 2;
  const hh = el.height / 2;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const corners = [
    { lx: -hw, ly: -hh },
    { lx: hw, ly: -hh },
    { lx: hw, ly: hh },
    { lx: -hw, ly: hh },
  ].map(({ lx, ly }) => ({
    x: cx + lx * cos - ly * sin,
    y: cy + lx * sin + ly * cos,
  }));

  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);

  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  };
}

function aabbsIntersect(
  a: { minX: number; minY: number; maxX: number; maxY: number },
  b: { minX: number; minY: number; maxX: number; maxY: number },
): boolean {
  return !(a.maxX < b.minX || a.minX > b.maxX || a.maxY < b.minY || a.minY > b.maxY);
}

function collectElementsInMarquee(
  elements: readonly EditorElement[],
  marqueePoster: { minX: number; minY: number; maxX: number; maxY: number },
): string[] {
  const ids: string[] = [];

  for (const el of elements) {
    if (el.visible === false) {
      continue;
    }

    if (el.type === "canvas-frame") {
      continue;
    }

    const box = posterAabbForElement(el);

    if (aabbsIntersect(box, marqueePoster)) {
      ids.push(el.id);
    }
  }

  return ids;
}

interface ViewportPanDrag {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startPanX: number;
  startPanY: number;
}

interface MarqueePointerSession {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  additive: boolean;
  active: boolean;
  root: "viewport" | "stage";
}

interface CanvasStageProps {
  project: EditorProject;
  selectedElementIds: readonly string[];
  isAuthenticated: boolean;
  onSelect: (elementId: string | null, additive?: boolean) => void;
  onMarqueeSelect: (
    elementIds: readonly string[],
    additive: boolean,
    /** Selection at marquee start; required for correct additive live preview. */
    additiveMergeBase?: readonly string[] | null,
  ) => void;
  onMoveElements: (moves: ReadonlyArray<{ elementId: string; x: number; y: number }>) => void;
  /** Live resize on canvas (not recorded per-frame in undo; use move-gesture snapshot). */
  onStarMapResize: (elementId: string, patch: Partial<EditorElement>) => void;
  /** After pointer-up commit; e.g. flag server star-map raster refresh after save. */
  onStarMapResizeGestureEnd?: () => void;
  onRemoveSelected: () => void;
  /** Called once when the user starts dragging an element (for undo grouping). */
  onMoveGestureStart?: () => void;
  /** Pointer went down on a draggable layer (before the first move). */
  onCanvasElementDragStart?: () => void;
  /**
   * Pointer released or drag ended. `scheduleAutosave === false` when the pointer
   * leaves the stage (debounce must not restart).
   */
  onCanvasElementDragEnd?: (scheduleAutosave: boolean) => void;
  /** Undo/redo in the bottom floating HUD; hidden when false. */
  historyHudVisible?: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  /** Rotate the poster horizontally and separate layers in Z while reordering in the left panel. */
  layerOrderDragPreview?: boolean;
  /** While reordering layers in the tree, draw stack using this order (null = project.elements). */
  layerOrderPreviewElements?: readonly EditorElement[] | null;
  /** Layer being reordered in the tree; only this layer uses preview depth in 3D mode. */
  layerOrderDragActiveId?: string | null;
}

export function CanvasStage({
  project,
  selectedElementIds,
  isAuthenticated,
  onSelect,
  onMarqueeSelect,
  onMoveElements,
  onStarMapResize,
  onStarMapResizeGestureEnd,
  onRemoveSelected,
  onMoveGestureStart,
  onCanvasElementDragStart,
  onCanvasElementDragEnd,
  historyHudVisible = false,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  layerOrderDragPreview = false,
  layerOrderPreviewElements = null,
  layerOrderDragActiveId = null,
}: CanvasStageProps) {
  const { t } = useLocale();
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef({ zoom: 1, panX: 0, panY: 0 });
  const panDragRef = useRef<ViewportPanDrag | null>(null);
  const fittedForRef = useRef<string | null>(null);
  /** Avoid re-fitting on every frame while layer-order drag preview stays active. */
  const layerOrderDragFitLatchRef = useRef(false);

  /** View before auto-fit on layer-order drag; restored when drag preview ends. */
  const viewBeforeLayerOrderDragRef = useRef<{
    zoom: number;
    panX: number;
    panY: number;
  } | null>(null);

  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [viewportPanPointerId, setViewportPanPointerId] = useState<number | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [alignmentGuides, setAlignmentGuides] = useState<AlignmentGuides | null>(null);
  const [zoomSliderOpen, setZoomSliderOpen] = useState(false);
  const zoomHudRef = useRef<HTMLDivElement | null>(null);
  const suppressNextStageClickClearRef = useRef(false);

  const [marqueeBox, setMarqueeBox] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);

  /** Viewport size for zoom HUD: percent is relative to fit-to-viewport zoom. */
  const [hudViewportSize, setHudViewportSize] = useState<{
    w: number;
    h: number;
  }>({ w: 0, h: 0 });

  const marqueeSessionRef = useRef<MarqueePointerSession | null>(null);
  /** Snapshot of `selectedElementIds` when marquee starts (additive merge). */
  const marqueeAdditiveBaseRef = useRef<readonly string[]>([]);
  const moveHistoryPrimedRef = useRef(false);
  const dragStateRef = useRef<DragState | null>(null);
  /** Viewport capture so move/up work over the grey area outside the poster. */
  const elementDragPointerIdRef = useRef<number | null>(null);
  const starMapResizeRef = useRef<StarMapResizeGesture | null>(null);
  /**
   * `releasePointerCapture` fires a synchronous `lostpointercapture`; we must not
   * run that handler during intentional release or it will nest `endElementDrag(false)`
   * and skip `onCanvasElementDragEnd(true)`.
   */
  const suppressViewportLostCaptureRef = useRef(false);

  dragStateRef.current = dragState;

  useLayoutEffect(() => {
    viewRef.current = { zoom, panX, panY };
  }, [zoom, panX, panY]);

  useLayoutEffect(() => {
    if (!layerOrderDragPreview) {
      layerOrderDragFitLatchRef.current = false;

      const snap = viewBeforeLayerOrderDragRef.current;

      if (snap != null) {
        viewBeforeLayerOrderDragRef.current = null;
        viewRef.current = {
          zoom: snap.zoom,
          panX: snap.panX,
          panY: snap.panY,
        };
        setZoom(snap.zoom);
        setPanX(snap.panX);
        setPanY(snap.panY);
      }

      return;
    }

    if (layerOrderDragFitLatchRef.current) {
      return;
    }

    viewBeforeLayerOrderDragRef.current = {
      zoom: viewRef.current.zoom,
      panX: viewRef.current.panX,
      panY: viewRef.current.panY,
    };

    const applyFit = (): boolean => {
      const el = viewportRef.current;

      if (!el) {
        return false;
      }

      const r = el.getBoundingClientRect();

      if (r.width < 8 || r.height < 8) {
        return false;
      }

      const next = computeFitFromViewportRect(r, project.posterWidth, project.posterHeight);
      const zoomFit = clamp(next.zoom * LAYER_ORDER_DRAG_FIT_ZOOM_FACTOR, MIN_ZOOM, MAX_ZOOM);
      const panXFit = (r.width - project.posterWidth * zoomFit) / 2;
      const panYFit = (r.height - project.posterHeight * zoomFit) / 2;

      layerOrderDragFitLatchRef.current = true;
      viewRef.current = {
        zoom: zoomFit,
        panX: panXFit,
        panY: panYFit,
      };
      setZoom(zoomFit);
      setPanX(panXFit);
      setPanY(panYFit);

      return true;
    };

    if (applyFit()) {
      return;
    }

    const id = requestAnimationFrame(() => {
      applyFit();
    });

    return () => {
      window.cancelAnimationFrame(id);
    };
  }, [layerOrderDragPreview, project.posterHeight, project.posterWidth]);

  useEffect(() => {
    if (selectedElementIds.length > 0) {
      return;
    }

    const stage = stageRef.current;

    if (!stage) {
      return;
    }

    const ae = document.activeElement;

    if (!(ae instanceof HTMLElement)) {
      return;
    }

    if (ae === stage || stage.contains(ae)) {
      ae.blur();
    }
  }, [selectedElementIds]);

  useEffect(() => {
    if (!zoomSliderOpen) {
      return;
    }

    const onPointerDownCapture = (event: PointerEvent) => {
      const node = zoomHudRef.current;

      if (node && !node.contains(event.target as Node)) {
        setZoomSliderOpen(false);
      }
    };

    document.addEventListener("pointerdown", onPointerDownCapture, true);

    return () => document.removeEventListener("pointerdown", onPointerDownCapture, true);
  }, [zoomSliderOpen]);

  const sortedElements = useMemo(() => {
    const showHiddenWhileLayerReorder = layerOrderDragPreview && layerOrderDragActiveId != null;

    const source =
      layerOrderPreviewElements != null
        ? [...layerOrderPreviewElements]
        : [...project.elements].sort((left, right) => left.layerOrder - right.layerOrder);

    const orderedForCanvas: EditorElement[] = [];

    for (const el of source) {
      const includeHiddenGhost = showHiddenWhileLayerReorder && el.id === layerOrderDragActiveId;

      if (el.visible !== false || includeHiddenGhost) {
        orderedForCanvas.push(el);
      }
    }

    return orderedForCanvas;
  }, [project.elements, layerOrderPreviewElements, layerOrderDragPreview, layerOrderDragActiveId]);

  /** Stack indices from persisted order; used for translateZ so non-dragged layers stay stable during list reorder preview. */
  const committedVisibleStackIndexById = useMemo(() => {
    const ordered = [...project.elements]
      .filter((element) => element.visible !== false)
      .sort((left, right) => left.layerOrder - right.layerOrder);

    const map = new Map<string, number>();

    ordered.forEach((el, index) => {
      map.set(el.id, index);
    });

    return map;
  }, [project.elements]);

  const selectedIdSet = useMemo(() => new Set(selectedElementIds), [selectedElementIds]);

  const selectionChromeLight = useMemo(
    () => isPosterBackgroundSimilarToEditorSelectionAccent(project.backgroundColor),
    [project.backgroundColor],
  );

  const marqueeStroke = selectionChromeLight ? MARQUEE_STROKE_ON_BLUE_POSTER : MARQUEE_STROKE;

  /**
   * Zoom HUD: percent relative to “fit to viewport” (100% = same as reset button).
   * Slider uses the same scale when the viewport size is known.
   */
  const zoomHudModel = useMemo(() => {
    const { w, h } = hudViewportSize;

    if (w < 8 || h < 8 || project.posterWidth <= 0 || project.posterHeight <= 0) {
      return { mode: "absolute" as const };
    }

    const fitZ = computeFitZoom(w, h, project.posterWidth, project.posterHeight);

    if (fitZ <= 1e-12) {
      return { mode: "absolute" as const };
    }

    return {
      mode: "fitRelative" as const,
      percent: clamp(Math.round((zoom / fitZ) * 100), ZOOM_HUD_MIN_PERCENT_OF_FIT, ZOOM_HUD_MAX_PERCENT_OF_FIT),
    };
  }, [hudViewportSize, zoom, project.posterWidth, project.posterHeight]);

  const zoomPercentForHud =
    zoomHudModel.mode === "fitRelative"
      ? zoomHudModel.percent
      : clamp(Math.round(zoom * 100), ZOOM_HUD_MIN_PERCENT_OF_FIT, ZOOM_HUD_MAX_PERCENT_OF_FIT);

  const clientToPoster = (
    clientX: number,
    clientY: number,
    viewportRect: DOMRect,
    z: number,
    px: number,
    py: number,
  ) => {
    const x = (clientX - viewportRect.left - px) / z;
    const y = (clientY - viewportRect.top - py) / z;

    return { x, y };
  };

  const applyMarqueeSelectionFromClient = useCallback(
    (session: MarqueePointerSession, endClientX: number, endClientY: number) => {
      if (!session.active) {
        return;
      }

      const vp = viewportRef.current;

      if (!vp) {
        return;
      }

      const rect = vp.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;
      const p0 = clientToPoster(session.startClientX, session.startClientY, rect, z, px, py);
      const p1 = clientToPoster(endClientX, endClientY, rect, z, px, py);

      const marqueePoster = {
        minX: Math.min(p0.x, p1.x),
        minY: Math.min(p0.y, p1.y),
        maxX: Math.max(p0.x, p1.x),
        maxY: Math.max(p0.y, p1.y),
      };

      const layerOrder = new Map(sortedElements.map((el, i) => [el.id, i] as const));

      const ids = collectElementsInMarquee(sortedElements, marqueePoster).sort(
        (a, b) => (layerOrder.get(a) ?? 0) - (layerOrder.get(b) ?? 0),
      );

      onMarqueeSelect(ids, session.additive, session.additive ? marqueeAdditiveBaseRef.current : undefined);
    },
    [sortedElements, onMarqueeSelect],
  );

  useLayoutEffect(() => {
    fittedForRef.current = null;
  }, [project.id, project.posterWidth, project.posterHeight]);

  useLayoutEffect(() => {
    const el = viewportRef.current;

    if (!el) {
      return;
    }

    const fitKey = `${project.id}:${project.posterWidth}x${project.posterHeight}`;

    const tryFit = () => {
      if (fittedForRef.current === fitKey) {
        return;
      }

      const r = el.getBoundingClientRect();

      if (r.width < 8 || r.height < 8) {
        return;
      }

      const next = computeFitFromViewportRect(r, project.posterWidth, project.posterHeight);

      fittedForRef.current = fitKey;
      setZoom(next.zoom);
      setPanX(next.panX);
      setPanY(next.panY);
    };

    const clampToHudZoom = () => {
      const r = el.getBoundingClientRect();

      if (r.width < 8 || r.height < 8) {
        return;
      }

      const v = viewRef.current;
      const nextZ = clampZoomToFitHudRange(v.zoom, r.width, r.height, project.posterWidth, project.posterHeight);

      if (Math.abs(nextZ - v.zoom) <= 1e-9) {
        return;
      }

      const cx = r.width / 2;
      const cy = r.height / 2;
      const ox = (cx - v.panX) / v.zoom;
      const oy = (cy - v.panY) / v.zoom;
      const newPanX = cx - ox * nextZ;
      const newPanY = cy - oy * nextZ;

      viewRef.current = { zoom: nextZ, panX: newPanX, panY: newPanY };
      setZoom(nextZ);
      setPanX(newPanX);
      setPanY(newPanY);
    };

    const ro = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();

        setHudViewportSize({ w: r.width, h: r.height });
        tryFit();
        clampToHudZoom();
      });
    });

    ro.observe(el);
    requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();

      setHudViewportSize({ w: r.width, h: r.height });
      tryFit();
      clampToHudZoom();
    });

    return () => ro.disconnect();
  }, [project.id, project.posterHeight, project.posterWidth]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space") {
        return;
      }

      if (!spaceKeyActivatesCanvasPan(event.target, viewportRef.current)) {
        return;
      }

      event.preventDefault();
      setSpaceHeld(true);
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space") {
        return;
      }

      setSpaceHeld(false);
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);

    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, []);

  useEffect(() => {
    const el = viewportRef.current;

    if (!el) {
      return;
    }

    const onWheel = (event: WheelEvent) => {
      const rect = el.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;

      let deltaX = event.deltaX;
      let deltaY = event.deltaY;

      if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
        deltaX *= 16;
        deltaY *= 16;
      } else if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
        deltaX *= rect.width;
        deltaY *= rect.height;
      }

      const zoomGesture = event.ctrlKey || event.metaKey;

      if (zoomGesture) {
        event.preventDefault();

        const mx = event.clientX - rect.left;
        const my = event.clientY - rect.top;
        const ox = (mx - px) / z;
        const oy = (my - py) / z;
        const factor = Math.exp(-deltaY * ZOOM_WHEEL_SENSITIVITY);

        const newZoom = clampZoomToFitHudRange(
          z * factor,
          rect.width,
          rect.height,
          project.posterWidth,
          project.posterHeight,
        );

        const newPanX = mx - ox * newZoom;
        const newPanY = my - oy * newZoom;

        viewRef.current = {
          zoom: newZoom,
          panX: newPanX,
          panY: newPanY,
        };
        setZoom(newZoom);
        setPanX(newPanX);
        setPanY(newPanY);

        return;
      }

      event.preventDefault();

      const nextPanX = px - deltaX;
      const nextPanY = py - deltaY;

      viewRef.current = { zoom: z, panX: nextPanX, panY: nextPanY };
      setPanX(nextPanX);
      setPanY(nextPanY);
    };

    el.addEventListener("wheel", onWheel, { passive: false });

    return () => el.removeEventListener("wheel", onWheel);
  }, [project.posterHeight, project.posterWidth]);

  const endViewportPan = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = panDragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    panDragRef.current = null;
    setViewportPanPointerId(null);

    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* capture may already be released */
    }
  }, []);

  const abortMarqueeSession = useCallback(() => {
    marqueeSessionRef.current = null;
    setMarqueeBox(null);
  }, []);

  const updateMarqueeBoxFromClient = useCallback(
    (session: MarqueePointerSession, clientX: number, clientY: number) => {
      const vp = viewportRef.current;

      if (!vp) {
        return;
      }

      const vr = vp.getBoundingClientRect();

      if (!session.active) {
        const dx = clientX - session.startClientX;
        const dy = clientY - session.startClientY;

        if (Math.hypot(dx, dy) >= MARQUEE_THRESHOLD_PX) {
          session.active = true;
        }
      }

      if (session.active) {
        setMarqueeBox({
          x: Math.min(session.startClientX, clientX) - vr.left,
          y: Math.min(session.startClientY, clientY) - vr.top,
          w: Math.abs(clientX - session.startClientX),
          h: Math.abs(clientY - session.startClientY),
        });
        applyMarqueeSelectionFromClient(session, clientX, clientY);
      }
    },
    [applyMarqueeSelectionFromClient],
  );

  const endStarMapResize = useCallback(
    (scheduleAutosave: boolean) => {
      const had = starMapResizeRef.current != null;

      starMapResizeRef.current = null;

      const capturePid = elementDragPointerIdRef.current;

      if (capturePid != null && viewportRef.current) {
        suppressViewportLostCaptureRef.current = true;

        try {
          viewportRef.current.releasePointerCapture(capturePid);
        } catch {
          /* */
        } finally {
          suppressViewportLostCaptureRef.current = false;
        }
      }

      elementDragPointerIdRef.current = null;

      if (had) {
        onStarMapResizeGestureEnd?.();
        onCanvasElementDragEnd?.(scheduleAutosave);
      }
    },
    [onCanvasElementDragEnd, onStarMapResizeGestureEnd],
  );

  const handleStarMapResizePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const g = starMapResizeRef.current;

      if (!g || !viewportRef.current) {
        return;
      }

      const el = project.elements.find((e) => e.id === g.elementId);

      if (!el) {
        return;
      }

      const rect = viewportRef.current.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;
      const p = clientToPoster(event.clientX, event.clientY, rect, z, px, py);
      const dpx = p.x - g.startPointerPoster.x;
      const dpy = p.y - g.startPointerPoster.y;
      const rad = (g.rotationDeg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const dw = dpx * cos + dpy * sin;
      const dh = -dpx * sin + dpy * cos;
      const minSide = 32;
      const maxDim = Math.max(project.posterWidth, project.posterHeight) * 8;

      if (g.resizeMode === "divider") {
        if (el.type !== "divider") {
          return;
        }

        const lockAspect = pointerEventResizeLocksAspectRatio(event);
        const minDividerProportionalSide = DIVIDER_CANVAS_RESIZE_MIN_WIDTH_PX;

        let nextW: number;
        let nextH: number;

        if (lockAspect) {
          ({ nextW, nextH } = computeProportionalResizeDimensions(
            g.startWidth,
            g.startHeight,
            dw,
            dh,
            minDividerProportionalSide,
            maxDim,
          ));
        } else {
          nextW = Math.min(maxDim, Math.max(DIVIDER_CANVAS_RESIZE_MIN_WIDTH_PX, g.startWidth + dw));
          nextH = Math.min(maxDim, Math.max(DIVIDER_CANVAS_RESIZE_MIN_HEIGHT_PX, g.startHeight + dh));
        }

        const patch = lockAspect
          ? patchDividerDimensionsResizeFromCenter(el, nextW, nextH)
          : patchDividerDimensionsForFreeResizeAnchorTopLeft(
              nextW,
              nextH,
              g.imageAnchorPosterX ?? el.x,
              g.imageAnchorPosterY ?? el.y,
            );

        onStarMapResize(el.id, patch);

        return;
      }

      if (g.resizeMode === "image") {
        if (el.type !== "image") {
          return;
        }

        const lockAspect = pointerEventResizeLocksAspectRatio(event);

        let nextW: number;
        let nextH: number;

        if (lockAspect) {
          ({ nextW, nextH } = computeProportionalResizeDimensions(
            g.startWidth,
            g.startHeight,
            dw,
            dh,
            minSide,
            maxDim,
          ));
        } else {
          nextW = Math.min(maxDim, Math.max(minSide, g.startWidth + dw));
          nextH = Math.min(maxDim, Math.max(minSide, g.startHeight + dh));
        }

        const patch = lockAspect
          ? patchImageDimensionsForProportionalResize(el, nextW, nextH)
          : patchImageDimensionsForFreeResizeAnchorTopLeft(
              nextW,
              nextH,
              g.imageAnchorPosterX ?? el.x,
              g.imageAnchorPosterY ?? el.y,
            );

        onStarMapResize(el.id, patch);

        return;
      }

      if (el.type !== "star-map") {
        return;
      }

      const aspectLock = pointerEventResizeLocksAspectRatio(event);

      let nextW: number;
      let nextH: number;

      if (g.resizeMode === "star-map-circle") {
        if (aspectLock) {
          const side = Math.min(maxDim, Math.max(minSide, g.startWidth + (dw + dh) / 2));

          nextW = nextH = side;
        } else {
          nextW = Math.min(maxDim, Math.max(minSide, g.startWidth + dw));
          nextH = Math.min(maxDim, Math.max(minSide, g.startHeight + dh));
        }
      } else if (aspectLock) {
        ({ nextW, nextH } = computeProportionalResizeDimensions(g.startWidth, g.startHeight, dw, dh, minSide, maxDim));
      } else {
        nextW = Math.min(maxDim, Math.max(minSide, g.startWidth + dw));
        nextH = Math.min(maxDim, Math.max(minSide, g.startHeight + dh));
      }

      const patch = aspectLock
        ? patchStarMapDimensionsForResize(el, nextW, nextH)
        : patchStarMapDimensionsForFreeResizeAnchorTopLeft(
            el,
            nextW,
            nextH,
            g.imageAnchorPosterX ?? el.x,
            g.imageAnchorPosterY ?? el.y,
          );

      onStarMapResize(el.id, patch);
    },
    [onStarMapResize, project.elements, project.posterHeight, project.posterWidth],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const ds = dragStateRef.current;

      if (!ds || !viewportRef.current) {
        return;
      }

      if (!moveHistoryPrimedRef.current) {
        moveHistoryPrimedRef.current = true;
        onMoveGestureStart?.();
      }

      const rect = viewportRef.current.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;
      const p = clientToPoster(event.clientX, event.clientY, rect, z, px, py);
      const rawX = p.x - ds.offsetX;
      const rawY = p.y - ds.offsetY;
      const dragged = project.elements.find((e) => e.id === ds.primaryId);
      const startPrimary = ds.initialPositions[ds.primaryId];

      if (!startPrimary) {
        setAlignmentGuides(null);

        return;
      }

      let primaryX = rawX;
      let primaryY = rawY;

      const pointerOnPoster = p.x >= 0 && p.x <= project.posterWidth && p.y >= 0 && p.y <= project.posterHeight;

      if (dragged && pointerOnPoster) {
        const excludeDragGroup = new Set(ds.memberIds);
        const threshold = ALIGN_SNAP_SCREEN_PX / z;

        const { xs, ys } = buildAlignmentTargets(
          project.elements,
          excludeDragGroup,
          project.posterWidth,
          project.posterHeight,
        );

        const sx = snapScalarAxis(rawX, dragged.width, xs, threshold);
        const sy = snapScalarAxis(rawY, dragged.height, ys, threshold);

        primaryX = sx.value;
        primaryY = sy.value;
        setAlignmentGuides({
          verticalX: sx.guide,
          horizontalY: sy.guide,
        });
      } else {
        setAlignmentGuides(null);
      }

      const dx = primaryX - startPrimary.x;
      const dy = primaryY - startPrimary.y;

      const moves = ds.memberIds
        .map((id) => {
          const start = ds.initialPositions[id];

          if (!start) {
            return null;
          }

          return {
            elementId: id,
            x: start.x + dx,
            y: start.y + dy,
          };
        })
        .filter((m): m is { elementId: string; x: number; y: number } => m != null);

      if (moves.length > 0) {
        onMoveElements(moves);
      }
    },
    [onMoveGestureStart, onMoveElements, project.elements, project.posterWidth, project.posterHeight],
  );

  const endElementDrag = useCallback(
    (scheduleAutosave = true) => {
      const capturePid = elementDragPointerIdRef.current;

      if (capturePid != null && viewportRef.current) {
        suppressViewportLostCaptureRef.current = true;

        try {
          viewportRef.current.releasePointerCapture(capturePid);
        } catch {
          /* capture may already be released */
        } finally {
          suppressViewportLostCaptureRef.current = false;
        }
      }

      elementDragPointerIdRef.current = null;

      const hadDrag = dragStateRef.current != null;

      dragStateRef.current = null;

      if (hadDrag) {
        onCanvasElementDragEnd?.(scheduleAutosave);
      }

      moveHistoryPrimedRef.current = false;
      setDragState(null);
      setAlignmentGuides(null);
    },
    [onCanvasElementDragEnd],
  );

  const finishMarqueeOnPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>): boolean => {
      if (dragStateRef.current != null && elementDragPointerIdRef.current === event.pointerId) {
        return false;
      }

      const session = marqueeSessionRef.current;

      if (!session || session.pointerId !== event.pointerId) {
        return false;
      }

      const { active, additive, root } = session;

      marqueeSessionRef.current = null;
      setMarqueeBox(null);

      const releaseEl = root === "viewport" ? viewportRef.current : stageRef.current;

      if (releaseEl) {
        try {
          releaseEl.releasePointerCapture(event.pointerId);
        } catch {
          /* capture may already be released */
        }
      }

      if (active) {
        applyMarqueeSelectionFromClient(session, event.clientX, event.clientY);
        suppressNextStageClickClearRef.current = true;
      } else if (!additive) {
        onSelect(null);
      }

      return true;
    },
    [applyMarqueeSelectionFromClient, onSelect],
  );

  const handleViewportPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (starMapResizeRef.current && elementDragPointerIdRef.current === event.pointerId) {
        handleStarMapResizePointerMove(event);

        return;
      }

      if (dragStateRef.current != null && elementDragPointerIdRef.current === event.pointerId) {
        handlePointerMove(event);

        return;
      }

      const ms = marqueeSessionRef.current;

      if (ms && ms.root === "viewport" && ms.pointerId === event.pointerId) {
        updateMarqueeBoxFromClient(ms, event.clientX, event.clientY);

        return;
      }

      const drag = panDragRef.current;

      if (!drag || drag.pointerId !== event.pointerId) {
        return;
      }

      const nextPanX = drag.startPanX + event.clientX - drag.startClientX;
      const nextPanY = drag.startPanY + event.clientY - drag.startClientY;

      viewRef.current = {
        zoom: viewRef.current.zoom,
        panX: nextPanX,
        panY: nextPanY,
      };
      setPanX(nextPanX);
      setPanY(nextPanY);
    },
    [handleStarMapResizePointerMove, handlePointerMove, updateMarqueeBoxFromClient],
  );

  const handleViewportPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (starMapResizeRef.current && elementDragPointerIdRef.current === event.pointerId) {
        endStarMapResize(true);

        return;
      }

      if (dragStateRef.current != null && elementDragPointerIdRef.current === event.pointerId) {
        // Grey padding around the poster is part of the editor; same autosave as releasing on the poster.
        endElementDrag(true);

        return;
      }

      if (finishMarqueeOnPointerUp(event)) {
        return;
      }

      endViewportPan(event);
    },
    [endStarMapResize, endElementDrag, finishMarqueeOnPointerUp, endViewportPan],
  );

  const handleViewportLostPointerCapture = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (suppressViewportLostCaptureRef.current) {
        return;
      }

      if (starMapResizeRef.current && elementDragPointerIdRef.current === event.pointerId) {
        endStarMapResize(false);

        return;
      }

      if (elementDragPointerIdRef.current === event.pointerId && dragStateRef.current != null) {
        endElementDrag(false);

        return;
      }

      const session = marqueeSessionRef.current;

      if (session && session.root === "viewport" && session.pointerId === event.pointerId) {
        abortMarqueeSession();

        return;
      }

      endViewportPan(event);
    },
    [endStarMapResize, endElementDrag, abortMarqueeSession, endViewportPan],
  );

  const handleViewportPointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (starMapResizeRef.current && elementDragPointerIdRef.current === event.pointerId) {
        endStarMapResize(false);

        return;
      }

      if (dragStateRef.current != null && elementDragPointerIdRef.current === event.pointerId) {
        endElementDrag(false);

        return;
      }

      const session = marqueeSessionRef.current;

      if (session && session.root === "viewport" && session.pointerId === event.pointerId) {
        abortMarqueeSession();

        return;
      }

      endViewportPan(event);
    },
    [endStarMapResize, endElementDrag, abortMarqueeSession, endViewportPan],
  );

  const handleStagePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || spaceHeld || event.target !== event.currentTarget) {
        return;
      }

      marqueeAdditiveBaseRef.current = selectedElementIds;
      marqueeSessionRef.current = {
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        additive: event.metaKey || event.ctrlKey,
        active: false,
        root: "stage",
      };

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        /* */
      }
    },
    [spaceHeld, selectedElementIds],
  );

  const handleStagePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (starMapResizeRef.current && elementDragPointerIdRef.current === event.pointerId) {
        handleStarMapResizePointerMove(event);

        return;
      }

      const session = marqueeSessionRef.current;

      if (session && session.pointerId === event.pointerId && session.root === "stage") {
        updateMarqueeBoxFromClient(session, event.clientX, event.clientY);

        return;
      }

      handlePointerMove(event);
    },
    [handleStarMapResizePointerMove, updateMarqueeBoxFromClient, handlePointerMove],
  );

  const handleStagePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (starMapResizeRef.current && elementDragPointerIdRef.current === event.pointerId) {
        endStarMapResize(true);

        return;
      }

      if (dragStateRef.current != null && elementDragPointerIdRef.current === event.pointerId) {
        endElementDrag(true);

        return;
      }

      if (finishMarqueeOnPointerUp(event)) {
        return;
      }

      endElementDrag(true);
    },
    [endStarMapResize, endElementDrag, finishMarqueeOnPointerUp],
  );

  const handleStagePointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (starMapResizeRef.current && elementDragPointerIdRef.current === event.pointerId) {
        endStarMapResize(false);

        return;
      }

      if (dragStateRef.current != null && elementDragPointerIdRef.current === event.pointerId) {
        endElementDrag(false);

        return;
      }

      const session = marqueeSessionRef.current;

      if (session && session.root === "stage" && session.pointerId === event.pointerId) {
        abortMarqueeSession();

        return;
      }

      endElementDrag(true);
    },
    [endStarMapResize, endElementDrag, abortMarqueeSession],
  );

  const handleStagePointerLeave = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (
        marqueeSessionRef.current &&
        marqueeSessionRef.current.pointerId === event.pointerId &&
        marqueeSessionRef.current.root === "stage"
      ) {
        return;
      }

      if (elementDragPointerIdRef.current != null && elementDragPointerIdRef.current === event.pointerId) {
        return;
      }

      endElementDrag(false);
    },
    [endElementDrag],
  );

  const handleStageLostPointerCapture = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const session = marqueeSessionRef.current;

      if (!session || session.pointerId !== event.pointerId || session.root !== "stage") {
        return;
      }

      abortMarqueeSession();
    },
    [abortMarqueeSession],
  );

  const applyFitToViewport = useCallback(() => {
    const el = viewportRef.current;

    if (!el) {
      return;
    }

    const r = el.getBoundingClientRect();

    if (r.width < 8 || r.height < 8) {
      return;
    }

    const next = computeFitFromViewportRect(r, project.posterWidth, project.posterHeight);

    viewRef.current = {
      zoom: next.zoom,
      panX: next.panX,
      panY: next.panY,
    };
    setZoom(next.zoom);
    setPanX(next.panX);
    setPanY(next.panY);
  }, [project.posterHeight, project.posterWidth]);

  const applyZoomFromSliderPercent = useCallback((percent: number) => {
    const el = viewportRef.current;

    if (!el) {
      return;
    }

    const pct = clamp(percent, ZOOM_HUD_MIN_PERCENT_OF_FIT, ZOOM_HUD_MAX_PERCENT_OF_FIT);
    const newZoom = pct / 100;
    const r = el.getBoundingClientRect();
    const { zoom: z, panX: px, panY: py } = viewRef.current;
    const cx = r.width / 2;
    const cy = r.height / 2;
    const ox = (cx - px) / z;
    const oy = (cy - py) / z;
    const newPanX = cx - ox * newZoom;
    const newPanY = cy - oy * newZoom;

    viewRef.current = {
      zoom: newZoom,
      panX: newPanX,
      panY: newPanY,
    };
    setZoom(newZoom);
    setPanX(newPanX);
    setPanY(newPanY);
  }, []);

  const applyZoomFromHudPercentOfFit = useCallback(
    (percent: number) => {
      const el = viewportRef.current;

      if (!el) {
        return;
      }

      const r = el.getBoundingClientRect();

      if (r.width < 8 || r.height < 8) {
        return;
      }

      const fitZ = computeFitZoom(r.width, r.height, project.posterWidth, project.posterHeight);

      if (fitZ <= 1e-12) {
        return;
      }

      const pct = clamp(percent, ZOOM_HUD_MIN_PERCENT_OF_FIT, ZOOM_HUD_MAX_PERCENT_OF_FIT);
      const newZoom = (pct / 100) * fitZ;
      const { zoom: z, panX: px, panY: py } = viewRef.current;
      const cx = r.width / 2;
      const cy = r.height / 2;
      const ox = (cx - px) / z;
      const oy = (cy - py) / z;
      const newPanX = cx - ox * newZoom;
      const newPanY = cy - oy * newZoom;

      viewRef.current = {
        zoom: newZoom,
        panX: newPanX,
        panY: newPanY,
      };
      setZoom(newZoom);
      setPanX(newPanX);
      setPanY(newPanY);
    },
    [project.posterHeight, project.posterWidth],
  );

  const handleLayerPointerDown = useCallback(
    (element: EditorElement, event: ReactPointerEvent<HTMLDivElement | SVGRectElement>) => {
      if (spaceHeld || element.locked || !viewportRef.current) {
        return;
      }

      event.stopPropagation();

      const additive = event.metaKey || event.ctrlKey;
      const rect = viewportRef.current.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;
      const p = clientToPoster(event.clientX, event.clientY, rect, z, px, py);

      const isDraggable = (id: string) => {
        const el = project.elements.find((e) => e.id === id);

        return Boolean(el && !el.locked && el.type !== "canvas-frame");
      };

      let dragTargetElement = element;

      // When several selected layers overlap, prefer dragging the topmost hit
      // among the selection. Do not steal pointer targets from an unselected
      // layer that is visually above a selected one (DOM hit target is `element`).
      if (!additive && selectedElementIds.length > 0 && selectedIdSet.has(element.id)) {
        const hitSelectedIds = new Set<string>();

        for (const id of selectedElementIds) {
          const el = project.elements.find((e) => e.id === id);

          if (!el || el.visible === false) {
            continue;
          }

          if (!isDraggable(id)) {
            continue;
          }

          if (posterPointInRotatedElementBounds(p.x, p.y, el)) {
            hitSelectedIds.add(id);
          }
        }

        if (hitSelectedIds.size > 0) {
          const topmost = topmostVisibleElementFromIdSet(sortedElements, hitSelectedIds);

          if (topmost && topmost.id !== element.id) {
            dragTargetElement = topmost;
          }
        }
      }

      let memberIds: string[];

      if (additive) {
        const nextSel = new Set(selectedElementIds);

        if (nextSel.has(element.id)) {
          nextSel.delete(element.id);
        } else {
          nextSel.add(element.id);
        }

        memberIds = [...nextSel].filter(isDraggable);
        onSelect(element.id, true);
      } else if (selectedElementIds.includes(dragTargetElement.id) && selectedElementIds.length > 1) {
        memberIds = selectedElementIds.filter(isDraggable);
      } else {
        if (!selectedElementIds.includes(dragTargetElement.id)) {
          onSelect(dragTargetElement.id, false);
        }

        memberIds = [dragTargetElement.id].filter(isDraggable);
      }

      if (memberIds.length === 0) {
        return;
      }

      if (!memberIds.includes(dragTargetElement.id)) {
        return;
      }

      const initialPositions: Record<string, { x: number; y: number }> = {};

      for (const id of memberIds) {
        const el = project.elements.find((e) => e.id === id);

        if (el) {
          initialPositions[id] = { x: el.x, y: el.y };
        }
      }

      const nextDrag: DragState = {
        primaryId: dragTargetElement.id,
        offsetX: p.x - dragTargetElement.x,
        offsetY: p.y - dragTargetElement.y,
        memberIds,
        initialPositions,
      };

      dragStateRef.current = nextDrag;
      onCanvasElementDragStart?.();
      setDragState(nextDrag);
      elementDragPointerIdRef.current = event.pointerId;

      try {
        viewportRef.current?.setPointerCapture(event.pointerId);
      } catch {
        /* capture may fail in edge environments */
      }
    },
    [
      spaceHeld,
      selectedElementIds,
      selectedIdSet,
      sortedElements,
      project.elements,
      onSelect,
      onCanvasElementDragStart,
    ],
  );

  const handleStarMapResizeHandlePointerDown = useCallback(
    (element: StarMapElement, event: ReactPointerEvent<HTMLButtonElement>) => {
      if (spaceHeld || element.locked || !viewportRef.current) {
        return;
      }

      event.stopPropagation();
      event.preventDefault();

      const normalized = normalizeStarMapConfig(element.config);
      const rect = viewportRef.current.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;
      const p = clientToPoster(event.clientX, event.clientY, rect, z, px, py);

      starMapResizeRef.current = {
        elementId: element.id,
        startPointerPoster: { x: p.x, y: p.y },
        startWidth: element.width,
        startHeight: element.height,
        rotationDeg: element.rotation,
        resizeMode: normalized.shape === "circle" ? "star-map-circle" : "star-map-rect",
        imageAnchorPosterX: element.x,
        imageAnchorPosterY: element.y,
      };

      onMoveGestureStart?.();
      onCanvasElementDragStart?.();
      elementDragPointerIdRef.current = event.pointerId;

      try {
        viewportRef.current.setPointerCapture(event.pointerId);
      } catch {
        /* */
      }
    },
    [spaceHeld, onMoveGestureStart, onCanvasElementDragStart],
  );

  const handleImageResizeHandlePointerDown = useCallback(
    (element: ImageElement, event: ReactPointerEvent<HTMLButtonElement>) => {
      if (spaceHeld || element.locked || !viewportRef.current) {
        return;
      }

      event.stopPropagation();
      event.preventDefault();

      const rect = viewportRef.current.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;
      const p = clientToPoster(event.clientX, event.clientY, rect, z, px, py);

      starMapResizeRef.current = {
        elementId: element.id,
        startPointerPoster: { x: p.x, y: p.y },
        startWidth: element.width,
        startHeight: element.height,
        rotationDeg: element.rotation,
        resizeMode: "image",
        imageAnchorPosterX: element.x,
        imageAnchorPosterY: element.y,
      };

      onMoveGestureStart?.();
      onCanvasElementDragStart?.();
      elementDragPointerIdRef.current = event.pointerId;

      try {
        viewportRef.current.setPointerCapture(event.pointerId);
      } catch {
        /* */
      }
    },
    [spaceHeld, onMoveGestureStart, onCanvasElementDragStart],
  );

  const handleDividerResizeHandlePointerDown = useCallback(
    (element: DividerElement, event: ReactPointerEvent<HTMLButtonElement>) => {
      if (spaceHeld || element.locked || !viewportRef.current) {
        return;
      }

      event.stopPropagation();
      event.preventDefault();

      const rect = viewportRef.current.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;
      const p = clientToPoster(event.clientX, event.clientY, rect, z, px, py);

      starMapResizeRef.current = {
        elementId: element.id,
        startPointerPoster: { x: p.x, y: p.y },
        startWidth: element.width,
        startHeight: element.height,
        rotationDeg: element.rotation,
        resizeMode: "divider",
        imageAnchorPosterX: element.x,
        imageAnchorPosterY: element.y,
      };

      onMoveGestureStart?.();
      onCanvasElementDragStart?.();
      elementDragPointerIdRef.current = event.pointerId;

      try {
        viewportRef.current.setPointerCapture(event.pointerId);
      } catch {
        /* */
      }
    },
    [spaceHeld, onMoveGestureStart, onCanvasElementDragStart],
  );

  const handleViewportPointerDownCapture = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const spacePan = spaceHeld && event.button === 0;
      const middlePan = event.button === 1;

      if (spacePan || middlePan) {
        event.preventDefault();
        event.stopPropagation();

        const v = viewRef.current;

        panDragRef.current = {
          pointerId: event.pointerId,
          startClientX: event.clientX,
          startClientY: event.clientY,
          startPanX: v.panX,
          startPanY: v.panY,
        };
        setViewportPanPointerId(event.pointerId);
        event.currentTarget.setPointerCapture(event.pointerId);

        return;
      }

      if (event.target === event.currentTarget && event.button === 0 && !spaceHeld) {
        marqueeAdditiveBaseRef.current = selectedElementIds;
        marqueeSessionRef.current = {
          pointerId: event.pointerId,
          startClientX: event.clientX,
          startClientY: event.clientY,
          additive: event.metaKey || event.ctrlKey,
          active: false,
          root: "viewport",
        };

        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* */
        }
      }
    },
    [spaceHeld, selectedElementIds],
  );

  const handleStageClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) {
        return;
      }

      if (suppressNextStageClickClearRef.current) {
        suppressNextStageClickClearRef.current = false;

        return;
      }

      if (event.metaKey || event.ctrlKey) {
        return;
      }

      onSelect(null);
    },
    [onSelect],
  );

  const handleStageKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Enter") {
        onSelect(null);
      }
    },
    [onSelect],
  );

  const handleZoomPanelWheel = useCallback((event: React.WheelEvent<HTMLDivElement>) => {
    event.stopPropagation();
  }, []);

  const handleZoomSliderChange = useCallback(
    (values: number[]) => {
      const next = values[0];

      if (next === undefined) {
        return;
      }

      if (zoomHudModel.mode === "fitRelative") {
        applyZoomFromHudPercentOfFit(next);
      } else {
        applyZoomFromSliderPercent(next);
      }
    },
    [zoomHudModel, applyZoomFromHudPercentOfFit, applyZoomFromSliderPercent],
  );

  const handleZoomPercentButtonClick = useCallback(() => {
    setZoomSliderOpen((open) => !open);
  }, []);

  const handleDeleteSelectedClick = useCallback(() => {
    onRemoveSelected();
  }, [onRemoveSelected]);

  return (
    <div
      ref={viewportRef}
      className={cn(
        "relative h-full min-h-0 min-w-0 touch-none overflow-hidden bg-[#ebebeb] select-none dark:bg-[#232323]",
        spaceHeld && viewportPanPointerId === null && "cursor-grab",
        viewportPanPointerId !== null && "cursor-grabbing",
        marqueeBox != null && "cursor-crosshair",
        dragState != null && "cursor-grabbing",
      )}
      aria-label="Poster canvas"
      onPointerDownCapture={handleViewportPointerDownCapture}
      onPointerMove={handleViewportPointerMove}
      onPointerUp={handleViewportPointerUp}
      onPointerCancel={handleViewportPointerCancel}
      onLostPointerCapture={handleViewportLostPointerCapture}
    >
      <div
        className="pointer-events-none absolute left-0 top-0 origin-top-left will-change-transform"
        style={{
          transform: `translate(${panX}px, ${panY}px)`,
        }}
      >
        <div
          ref={stageRef}
          role="button"
          tabIndex={0}
          className={cn(
            "pointer-events-auto relative shrink-0 overflow-visible outline-none focus-visible:ring-2 focus-visible:ring-ring",
            layerOrderDragPreview && "transform-3d",
            dragState != null && "cursor-grabbing",
          )}
          style={{
            width: `${project.posterWidth * zoom}px`,
            height: `${project.posterHeight * zoom}px`,
            ...(layerOrderDragPreview
              ? {
                  transform: `perspective(${Math.min(
                    2400,
                    Math.max(900, project.posterWidth * zoom * 3),
                  )}px) rotateY(${LAYER_ORDER_DRAG_PREVIEW_ROTATE_Y_DEG}deg)`,
                  transformOrigin: "50% 50% 0",
                  transformStyle: "preserve-3d",
                  transition: "transform 300ms cubic-bezier(0.4, 0, 0.2, 1)",
                }
              : {
                  transform: "none",
                  transition: "transform 300ms cubic-bezier(0.4, 0, 0.2, 1)",
                }),
          }}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerCancel}
          onPointerLeave={handleStagePointerLeave}
          onLostPointerCapture={handleStageLostPointerCapture}
          onClick={handleStageClick}
          onKeyDown={handleStageKeyDown}
        >
          <div
            className="pointer-events-none absolute inset-0 z-0"
            style={{ backgroundColor: project.backgroundColor }}
            aria-hidden
          />
          <PosterCanvasBackground
            isAuthenticated={isAuthenticated}
            userImageId={project.posterBackgroundImageVisible === false ? null : project.posterBackgroundUserImageId}
            objectFit={project.posterBackgroundObjectFit}
            objectPosition={project.posterBackgroundObjectPosition}
          />
          {sortedElements.map((element, stackIndex) => (
            <CanvasElementLayer
              key={element.id}
              element={element}
              stackIndex={stackIndex}
              zoom={zoom}
              layerOrderDragPreview={layerOrderDragPreview}
              layerOrderDragActiveId={layerOrderDragActiveId}
              committedVisibleStackIndexById={committedVisibleStackIndexById}
              project={project}
              isAuthenticated={isAuthenticated}
              dragState={dragState}
              spaceHeld={spaceHeld}
              isSelected={selectedIdSet.has(element.id)}
              onLayerPointerDown={handleLayerPointerDown}
              onSelect={onSelect}
            />
          ))}

          {selectedElementIds.length > 0 ? (
            <div className={cn("pointer-events-none absolute inset-0 z-14", layerOrderDragPreview && "transform-3d")}>
              {sortedElements.map((element, stackIndex) => {
                if (!selectedIdSet.has(element.id)) {
                  return null;
                }

                return (
                  <CanvasSelectionChrome
                    key={`selection-chrome-${element.id}`}
                    element={element}
                    stackIndex={stackIndex}
                    zoom={zoom}
                    layerOrderDragPreview={layerOrderDragPreview}
                    layerOrderDragActiveId={layerOrderDragActiveId}
                    committedVisibleStackIndexById={committedVisibleStackIndexById}
                    selectionChromeLight={selectionChromeLight}
                    selectedElementIdsLength={selectedElementIds.length}
                    onStarMapResizeHandlePointerDown={handleStarMapResizeHandlePointerDown}
                    onImageResizeHandlePointerDown={handleImageResizeHandlePointerDown}
                    onDividerResizeHandlePointerDown={handleDividerResizeHandlePointerDown}
                  />
                );
              })}
            </div>
          ) : null}

          {alignmentGuides && (alignmentGuides.verticalX !== null || alignmentGuides.horizontalY !== null) ? (
            <div className="pointer-events-none absolute inset-0 z-15" aria-hidden>
              {alignmentGuides.verticalX !== null ? (
                <div
                  className="absolute top-0"
                  style={{
                    left: alignmentGuides.verticalX * zoom,
                    width: 1,
                    height: project.posterHeight * zoom,
                    backgroundColor:
                      Math.abs(alignmentGuides.verticalX - project.posterWidth / 2) < 1e-3
                        ? POSTER_CENTER_GUIDE_COLOR
                        : ALIGN_GUIDE_COLOR,
                    boxShadow: "0 0 0 0.5px rgba(255,255,255,0.35)",
                  }}
                />
              ) : null}
              {alignmentGuides.horizontalY !== null ? (
                <div
                  className="absolute left-0"
                  style={{
                    top: alignmentGuides.horizontalY * zoom,
                    height: 1,
                    width: project.posterWidth * zoom,
                    backgroundColor: ALIGN_GUIDE_COLOR,
                    boxShadow: "0 0 0 0.5px rgba(255,255,255,0.35)",
                  }}
                />
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {marqueeBox != null && marqueeBox.w > 0 && marqueeBox.h > 0 ? (
        <div
          className={cn("pointer-events-none absolute z-25", selectionChromeLight ? "bg-white/15" : "bg-[#2198ed]/15")}
          style={{
            left: marqueeBox.x,
            top: marqueeBox.y,
            width: marqueeBox.w,
            height: marqueeBox.h,
            boxShadow: `inset 0 0 0 1px ${marqueeStroke}`,
          }}
          aria-hidden
        />
      ) : null}

      <div
        ref={zoomHudRef}
        className="pointer-events-none absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center"
        role="status"
      >
        {zoomSliderOpen ? (
          <div
            className="pointer-events-auto mb-2 flex w-48 flex-col gap-1 rounded-lg border border-border/80 bg-background/95 px-3 py-2.5 shadow-lg backdrop-blur-sm"
            onWheel={handleZoomPanelWheel}
          >
            <Slider
              aria-label={t("editorCanvasZoomSliderAria")}
              min={ZOOM_HUD_MIN_PERCENT_OF_FIT}
              max={ZOOM_HUD_MAX_PERCENT_OF_FIT}
              step={1}
              value={[zoomPercentForHud]}
              onValueChange={handleZoomSliderChange}
            />
          </div>
        ) : null}
        <div
          className={cn(
            "pointer-events-auto flex items-center gap-2 rounded-lg border border-border/80 bg-background/95 px-2.5 py-1.5 text-sm shadow-lg backdrop-blur-sm",
            "text-foreground",
          )}
        >
          {historyHudVisible && onUndo && onRedo ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                className="size-7"
                disabled={!canUndo}
                aria-label={t("editorUndoAria")}
                title={t("editorUndoAria")}
                onClick={onUndo}
              >
                <Undo2 className="size-3.5 opacity-80" aria-hidden />
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                className="size-7"
                disabled={!canRedo}
                aria-label={t("editorRedoAria")}
                title={t("editorRedoAria")}
                onClick={onRedo}
              >
                <Redo2 className="size-3.5 opacity-80" aria-hidden />
              </Button>
              <div className="mx-0.5 h-5 w-px shrink-0 bg-border" aria-hidden />
            </>
          ) : null}
          <button
            type="button"
            className={cn(
              "min-w-11 rounded-md px-1 py-0.5 text-left tabular-nums text-muted-foreground transition-colors",
              "hover:bg-muted/80 hover:text-foreground",
              zoomSliderOpen && "bg-muted/60 text-foreground",
            )}
            aria-expanded={zoomSliderOpen}
            aria-label={t("editorCanvasZoomPercentAria")}
            onClick={handleZoomPercentButtonClick}
          >
            {zoomPercentForHud}%
          </button>
          <Button
            type="button"
            variant="secondary"
            size="icon-sm"
            className="size-7"
            aria-label={t("editorCanvasZoomFitAria")}
            title={t("editorCanvasZoomFitAria")}
            onClick={applyFitToViewport}
          >
            <Fullscreen className="size-3.5 opacity-80" aria-hidden />
          </Button>
          {selectedElementIds.length > 0 ? (
            <>
              <div className="mx-0.5 h-5 w-px shrink-0 bg-border" aria-hidden />
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                className="size-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
                aria-label={selectedElementIds.length > 1 ? t("editorCanvasDeleteSelectedAria") : t("delete")}
                title={selectedElementIds.length > 1 ? t("editorCanvasDeleteSelectedAria") : t("delete")}
                onClick={handleDeleteSelectedClick}
              >
                <Trash2 className="size-3.5" aria-hidden />
              </Button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

interface CanvasElementLayerProps {
  element: EditorElement;
  stackIndex: number;
  zoom: number;
  layerOrderDragPreview: boolean;
  layerOrderDragActiveId: string | null;
  committedVisibleStackIndexById: Map<string, number>;
  project: EditorProject;
  isAuthenticated: boolean;
  dragState: DragState | null;
  spaceHeld: boolean;
  isSelected: boolean;
  onLayerPointerDown: (element: EditorElement, event: ReactPointerEvent<HTMLDivElement | SVGRectElement>) => void;
  onSelect: (elementId: string | null, additive?: boolean) => void;
}

function CanvasElementLayer({
  element,
  stackIndex,
  zoom,
  layerOrderDragPreview,
  layerOrderDragActiveId,
  committedVisibleStackIndexById,
  project,
  isAuthenticated,
  dragState,
  spaceHeld,
  isSelected,
  onLayerPointerDown,
  onSelect,
}: CanvasElementLayerProps) {
  const isLayerOrderHiddenGhost =
    layerOrderDragPreview && layerOrderDragActiveId === element.id && element.visible === false;

  let elementCursorClass = "cursor-move";

  if (dragState != null) {
    elementCursorClass = "cursor-grabbing";
  } else if (element.locked || element.type === "canvas-frame") {
    elementCursorClass = "cursor-default";
  } else if (spaceHeld) {
    elementCursorClass = "cursor-grab";
  }

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      onLayerPointerDown(element, event);
    },
    [element, onLayerPointerDown],
  );

  const handleClick = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.stopPropagation();

        const additive = event.metaKey || event.ctrlKey;

        onSelect(element.id, additive);
      }
    },
    [element.id, onSelect],
  );

  const handleCanvasFrameStrokePointerDown = useCallback(
    (event: ReactPointerEvent<SVGRectElement>) => {
      onLayerPointerDown(element, event);
    },
    [element, onLayerPointerDown],
  );

  return (
    <div
      role="button"
      tabIndex={element.type === "canvas-frame" || isLayerOrderHiddenGhost ? -1 : 0}
      className={cn(
        "absolute outline-none",
        layerOrderDragPreview && "transform-3d",
        !isSelected && "focus-visible:ring-2 focus-visible:ring-ring",
        element.type === "canvas-frame" && "pointer-events-none",
        isLayerOrderHiddenGhost && "pointer-events-none opacity-50",
        elementCursorClass,
      )}
      style={layerOuterFramePlacementStyle(
        element,
        stackIndex,
        zoom,
        layerOrderDragPreview,
        layerOrderDragActiveId,
        committedVisibleStackIndexById,
      )}
      onPointerDown={element.type === "canvas-frame" || isLayerOrderHiddenGhost ? undefined : handlePointerDown}
      onClick={element.type === "canvas-frame" || isLayerOrderHiddenGhost ? undefined : handleClick}
      onKeyDown={isLayerOrderHiddenGhost ? undefined : handleKeyDown}
    >
      <div className="relative h-full w-full">
        <div
          className={cn(
            "h-full w-full transition-none",
            element.type === "star-map" ? "overflow-visible" : "overflow-hidden",
            element.type === "canvas-frame" && "pointer-events-none",
          )}
          style={
            element.type === "star-map"
              ? undefined
              : posterOverflowMaskStyle(
                  zoom,
                  project.posterWidth,
                  project.posterHeight,
                  element.x,
                  element.y,
                  element.width,
                  element.height,
                )
          }
        >
          {renderElementPreview(
            element,
            project,
            isAuthenticated,
            zoom,
            element.type === "canvas-frame" ? handleCanvasFrameStrokePointerDown : undefined,
          )}
        </div>
      </div>
    </div>
  );
}

interface CanvasSelectionChromeProps {
  element: EditorElement;
  stackIndex: number;
  zoom: number;
  layerOrderDragPreview: boolean;
  layerOrderDragActiveId: string | null;
  committedVisibleStackIndexById: Map<string, number>;
  selectionChromeLight: boolean;
  selectedElementIdsLength: number;
  onStarMapResizeHandlePointerDown: (element: StarMapElement, event: ReactPointerEvent<HTMLButtonElement>) => void;
  onImageResizeHandlePointerDown: (element: ImageElement, event: ReactPointerEvent<HTMLButtonElement>) => void;
  onDividerResizeHandlePointerDown: (element: DividerElement, event: ReactPointerEvent<HTMLButtonElement>) => void;
}

function CanvasSelectionChrome({
  element,
  stackIndex,
  zoom,
  layerOrderDragPreview,
  layerOrderDragActiveId,
  committedVisibleStackIndexById,
  selectionChromeLight,
  selectedElementIdsLength,
  onStarMapResizeHandlePointerDown,
  onImageResizeHandlePointerDown,
  onDividerResizeHandlePointerDown,
}: CanvasSelectionChromeProps) {
  const { t } = useLocale();
  const selectionChromePad = selectionChromePadForElement(element);

  const showResizeHandle =
    RESIZE_HANDLE_ELEMENT_TYPES.has(element.type) && selectedElementIdsLength === 1 && !element.locked;

  const handleResizeHandlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (element.type === "star-map") {
        onStarMapResizeHandlePointerDown(element as StarMapElement, event);
      } else if (element.type === "image") {
        onImageResizeHandlePointerDown(element as ImageElement, event);
      } else {
        onDividerResizeHandlePointerDown(element as DividerElement, event);
      }
    },
    [element, onStarMapResizeHandlePointerDown, onImageResizeHandlePointerDown, onDividerResizeHandlePointerDown],
  );

  return (
    <div
      className={cn("absolute outline-none", layerOrderDragPreview && "transform-3d")}
      style={layerOuterFramePlacementStyle(
        element,
        stackIndex,
        zoom,
        layerOrderDragPreview,
        layerOrderDragActiveId,
        committedVisibleStackIndexById,
      )}
    >
      <span
        className={cn(
          "absolute z-10 max-w-48 translate-y-px truncate rounded-t-[3px] px-1.5 py-0.5 text-left text-[11px] font-medium leading-tight shadow-sm",
          selectionChromeLight ? "bg-white text-neutral-900" : "bg-[#2198ed] text-white",
        )}
        title={element.name}
        style={{
          left: `${-selectionChromePad.padX * zoom}px`,
          bottom: `calc(100% + ${selectionChromePad.padY * zoom}px)`,
        }}
      >
        {element.name}
      </span>
      <div className="relative h-full w-full">
        <div
          className={cn(
            "pointer-events-none absolute z-1 border-2 border-solid",
            selectionChromeLight ? "border-white" : "border-[#2198ed]",
          )}
          style={
            selectionChromePad.padX > 0 || selectionChromePad.padY > 0
              ? {
                  left: `${-selectionChromePad.padX * zoom}px`,
                  top: `${-selectionChromePad.padY * zoom}px`,
                  width: `calc(100% + ${2 * selectionChromePad.padX * zoom}px)`,
                  height: `calc(100% + ${2 * selectionChromePad.padY * zoom}px)`,
                }
              : { inset: 0 }
          }
        >
          {showResizeHandle ? (
            <button
              type="button"
              className={cn(
                "pointer-events-auto absolute bottom-0 right-0 z-2 size-2.5 translate-x-1/2 translate-y-1/2 rounded-full border-2 bg-white shadow-sm touch-none cursor-nwse-resize",
                selectionChromeLight ? "border-neutral-900" : "border-[#2198ed]",
              )}
              aria-label={
                element.type === "star-map"
                  ? t("editorStarMapResizeHandleAria")
                  : element.type === "image"
                    ? t("editorImageResizeHandleAria")
                    : t("editorDividerResizeHandleAria")
              }
              title={
                element.type === "star-map"
                  ? t("editorStarMapResizeHandleAria")
                  : element.type === "image"
                    ? t("editorImageResizeHandleAria")
                    : t("editorDividerResizeHandleAria")
              }
              onPointerDown={handleResizeHandlePointerDown}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function PosterCanvasBackground({
  userImageId,
  objectFit,
  objectPosition,
  isAuthenticated,
}: {
  userImageId: string | null;
  objectFit: PosterBackgroundObjectFit;
  objectPosition: PosterBackgroundObjectPosition;
  isAuthenticated: boolean;
}) {
  const id = userImageId?.trim() ?? "";
  const cssObjectPosition = posterBackgroundCssObjectPosition(objectPosition);
  const cssObjectFit: CSSProperties["objectFit"] = objectFit === "fill" ? "fill" : objectFit;
  const [url, setUrl] = useState<string | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !id) {
      queueMicrotask(() => {
        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
          blobUrlRef.current = null;
        }

        setUrl(null);
      });

      return;
    }

    let cancelled = false;

    const loadImage = async () => {
      try {
        const blob = await fetchUserImageBlob(id);

        if (cancelled) {
          return;
        }

        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
        }

        const objectUrl = URL.createObjectURL(blob);

        blobUrlRef.current = objectUrl;
        setUrl(objectUrl);
      } catch {
        if (!cancelled) {
          if (blobUrlRef.current) {
            URL.revokeObjectURL(blobUrlRef.current);
            blobUrlRef.current = null;
          }

          setUrl(null);
        }
      }
    };

    void loadImage();

    return () => {
      cancelled = true;

      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [id, isAuthenticated]);

  if (!url) {
    return null;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- object/data URL from an authorized fetch; next/image can't optimize it
    <img
      alt=""
      src={url}
      className="pointer-events-none absolute inset-0 z-1 size-full max-h-none max-w-none select-none"
      style={{
        objectFit: cssObjectFit,
        objectPosition: cssObjectPosition,
      }}
    />
  );
}

function ImagePreview({ element, isAuthenticated }: { element: ImageElement; isAuthenticated: boolean }) {
  const id = element.config.userImageId?.trim() ?? "";

  const objectFit: PosterBackgroundObjectFit =
    element.config.objectFit === "contain" || element.config.objectFit === "fill" ? element.config.objectFit : "cover";

  const objectPosition: PosterBackgroundObjectPosition = element.config.objectPosition ?? "center";
  const cssObjectPosition = posterBackgroundCssObjectPosition(objectPosition);
  const cssObjectFit: CSSProperties["objectFit"] = objectFit === "fill" ? "fill" : objectFit;
  const [url, setUrl] = useState<string | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !id) {
      queueMicrotask(() => {
        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
          blobUrlRef.current = null;
        }

        setUrl(null);
      });

      return;
    }

    let cancelled = false;

    const loadImage = async () => {
      try {
        const blob = await fetchUserImageBlob(id);

        if (cancelled) {
          return;
        }

        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
        }

        const objectUrl = URL.createObjectURL(blob);

        blobUrlRef.current = objectUrl;
        setUrl(objectUrl);
      } catch {
        if (!cancelled) {
          if (blobUrlRef.current) {
            URL.revokeObjectURL(blobUrlRef.current);
            blobUrlRef.current = null;
          }

          setUrl(null);
        }
      }
    };

    void loadImage();

    return () => {
      cancelled = true;

      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [id, isAuthenticated]);

  const handleDragStart = useCallback((e: React.DragEvent<HTMLImageElement>) => {
    e.preventDefault();
  }, []);

  if (!url) {
    return (
      <div className="flex size-full items-center justify-center bg-muted/30" role="img" aria-label={element.name}>
        <ImageIcon className="size-10 shrink-0 text-muted-foreground/50" aria-hidden />
      </div>
    );
  }

  return (
    <div className="relative size-full select-none overflow-hidden">
      <Image
        src={url}
        alt=""
        fill
        draggable={false}
        onDragStart={handleDragStart}
        className="pointer-events-none max-h-none max-w-none select-none"
        style={{
          objectFit: cssObjectFit,
          objectPosition: cssObjectPosition,
        }}
        sizes="512px"
        unoptimized
      />
    </div>
  );
}

function renderElementPreview(
  element: EditorElement,
  project: EditorProject,
  isAuthenticated: boolean,
  layoutZoom: number,
  onCanvasFrameStrokePointerDown?: (event: ReactPointerEvent<SVGRectElement>) => void,
) {
  switch (element.type) {
    case "star-map":
      return (
        <StarMapPreview
          element={element}
          isAuthenticated={isAuthenticated}
          layoutZoom={layoutZoom}
          posterWidth={project.posterWidth}
          posterHeight={project.posterHeight}
        />
      );
    case "date":
      return <DatePreview element={element} layoutZoom={layoutZoom} />;
    case "divider":
      return <DividerPreview element={element} />;
    case "canvas-frame":
      return (
        <CanvasFramePreview
          element={element}
          posterWidth={project.posterWidth}
          posterHeight={project.posterHeight}
          onStrokePointerDown={onCanvasFrameStrokePointerDown}
        />
      );
    case "text":
      return <TextPreview element={element} layoutZoom={layoutZoom} />;
    case "coordinates":
      return <CoordinatesPreview element={element} layoutZoom={layoutZoom} />;
    case "image":
      return <ImagePreview element={element} isAuthenticated={isAuthenticated} />;
  }
}

function StarMapPreview({
  element,
  isAuthenticated,
  layoutZoom,
  posterWidth,
  posterHeight,
}: {
  element: StarMapElement;
  isAuthenticated: boolean;
  layoutZoom: number;
  posterWidth: number;
  posterHeight: number;
}) {
  const normalized = useMemo(() => normalizeStarMapConfig(element.config), [element.config]);
  const previewKey = useMemo(() => starMapPreviewConfigJson(normalized), [normalized]);
  const geoDate = normalized.date;
  const geoTime = normalized.time;
  const geoLat = normalized.lat;
  const geoLon = normalized.lon;
  const geoTimezone = normalized.timezone;
  const geoShape = normalized.shape;
  const geoLang = normalized.lang;

  const geometryKey = useMemo(
    () =>
      starMapGeometryConfigJson({
        date: geoDate,
        time: geoTime,
        lat: geoLat,
        lon: geoLon,
        timezone: geoTimezone,
        shape: geoShape,
        lang: geoLang,
      } as StarMapConfig),
    [geoDate, geoTime, geoLat, geoLon, geoTimezone, geoShape, geoLang],
  );

  const [skeletonSvg, setSkeletonSvg] = useState<string | null>(null);
  const [isPreviewRefreshing, setIsPreviewRefreshing] = useState(false);

  const bakedPreview = useMemo(() => {
    if (!skeletonSvg) {
      return null;
    }

    return bakeStarMapSkeleton(skeletonSvg, { ...normalized } as Record<string, unknown>);
  }, [skeletonSvg, normalized]);

  const fallbackSrc = element.projectId && !isAuthenticated ? getStarMapImage(element.projectId, previewKey) : null;

  useEffect(() => {
    const projectId = element.projectId;

    if (!isAuthenticated || !projectId) {
      if (skeletonSvg) {
        queueMicrotask(() => setSkeletonSvg(null));
      }

      queueMicrotask(() => setIsPreviewRefreshing(false));

      return;
    }

    // Blur the previous baked preview while debouncing + fetching; keep old SVG until the new one arrives.
    setIsPreviewRefreshing(true);

    const ac = new AbortController();

    const debounceTimer = window.setTimeout(() => {
      const loadPreview = async () => {
        try {
          const raw = await fetchStarMapPreview(projectId, previewKey, {
            signal: ac.signal,
            clientBake: true,
          });

          if (ac.signal.aborted) {
            return;
          }

          setSkeletonSvg(raw);
        } catch {
          if (!ac.signal.aborted) {
            setSkeletonSvg(null);
          }
        } finally {
          if (!ac.signal.aborted) {
            setIsPreviewRefreshing(false);
          }
        }
      };

      void loadPreview();
    }, STAR_MAP_PREVIEW_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(debounceTimer);
      ac.abort();
    };
    // Intentionally omit previewKey from deps: refetch only when geometry changes. `previewKey` here is the value from the same render as `geometryKey`, so the POST body matches current editor state when geometry updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
  }, [isAuthenticated, element.projectId, geometryKey]);

  const imageSrc = bakedPreview ?? fallbackSrc;
  const isCircle = normalized.shape === "circle";
  const w = element.width;
  const h = element.height;
  const minSide = Math.min(w, h);

  const ringsSorted = useMemo(
    () => sortStarMapRingsForDraw(w, h, normalized.mapRingFrames),
    [w, h, normalized.mapRingFrames],
  );

  /** Inscribed square (circle mode): `rounded-full` on a non-square box is a stadium, not a circle. */
  const circleBoxPct =
    isCircle && w > 0 && h > 0
      ? {
          left: `${((w - minSide) / (2 * w)) * 100}%`,
          top: `${((h - minSide) / (2 * h)) * 100}%`,
          width: `${(minSide / w) * 100}%`,
          height: `${(minSide / h) * 100}%`,
        }
      : null;

  const ringViewBox = useMemo(
    () => starMapRingSvgViewBoxString(isCircle ? "circle" : "rect", w, h, minSide, normalized.mapRingFrames),
    [isCircle, w, h, minSide, normalized.mapRingFrames],
  );

  const ringCx = isCircle ? minSide / 2 : w / 2;
  const ringCy = isCircle ? minSide / 2 : h / 2;

  /** Poster fade mask applies only to the clipped map (not ring SVG), so rings can extend past the layer without being masked away. */
  const mapPosterMaskStyle = posterOverflowMaskStyle(
    layoutZoom,
    posterWidth,
    posterHeight,
    isCircle ? element.x + (w - minSide) / 2 : element.x,
    isCircle ? element.y + (h - minSide) / 2 : element.y,
    isCircle ? minSide : w,
    isCircle ? minSide : h,
  );

  return (
    <div className="relative h-full w-full overflow-visible">
      <div
        className={cn("absolute overflow-hidden", isCircle ? "rounded-full" : "inset-0 rounded-none")}
        style={{
          backgroundColor: normalized.backgroundColor,
          borderWidth: layoutZoom,
          borderStyle: "solid",
          borderColor: "rgba(255, 255, 255, 0.1)",
          ...(isCircle && circleBoxPct != null ? circleBoxPct : { inset: 0 }),
          ...mapPosterMaskStyle,
        }}
      >
        {imageSrc && (
          <div
            className="absolute inset-0 w-full h-full transition-[filter] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[filter] [&_svg]:h-full [&_svg]:w-full [&_svg]:block"
            style={{
              filter: isPreviewRefreshing ? `blur(${2 * layoutZoom}px)` : "none",
            }}
            dangerouslySetInnerHTML={{ __html: imageSrc }}
          />
        )}
        {isPreviewRefreshing ? (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center" aria-hidden>
            <Loader2Icon className="size-10 animate-spin text-foreground motion-reduce:animate-none" aria-hidden />
          </div>
        ) : null}
      </div>
      {ringsSorted.length > 0 ? (
        <svg
          className="pointer-events-none absolute z-2"
          viewBox={ringViewBox}
          preserveAspectRatio="xMidYMid meet"
          overflow="visible"
          style={{
            overflow: "visible",
            ...(isCircle && circleBoxPct != null ? circleBoxPct : { inset: 0, width: "100%", height: "100%" }),
          }}
          aria-hidden
        >
          {ringsSorted.map((ring) => {
            const r = starMapRingStrokeCenterRadius(w, h, ring.inset, ring.strokeWidth);
            const dash = starMapRingLineDash(ring.lineStyle, ring.strokeWidth);

            return (
              <circle
                key={ring.id}
                cx={ringCx}
                cy={ringCy}
                r={Math.max(0, r)}
                fill="none"
                stroke={ring.color}
                strokeWidth={ring.strokeWidth}
                {...dash}
              />
            );
          })}
        </svg>
      ) : null}
    </div>
  );
}

function DatePreview({ element, layoutZoom }: { element: DateElement; layoutZoom: number }) {
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    dateStyle: element.config.format === "numeric" ? undefined : element.config.format === "short" ? undefined : "long",
    month: element.config.format === "short" ? "short" : undefined,
    day: element.config.format === "short" ? "numeric" : undefined,
    year: element.config.format === "short" ? "numeric" : undefined,
  }).format(new Date(element.config.date));

  return (
    <div
      className="w-full h-full flex items-center justify-center text-center"
      style={{
        color: element.config.color,
        fontFamily: element.config.fontFamily,
        fontSize: `${element.config.fontSize * layoutZoom}px`,
        fontWeight: element.config.fontWeight,
      }}
    >
      {formattedDate}
    </div>
  );
}

function CanvasFramePreview({
  element,
  posterWidth,
  posterHeight,
  onStrokePointerDown,
}: {
  element: CanvasFrameElement;
  posterWidth: number;
  posterHeight: number;
  onStrokePointerDown?: (event: ReactPointerEvent<SVGRectElement>) => void;
}) {
  const pw = posterWidth;
  const ph = posterHeight;
  const { color, strokeWidth, inset, borderRadius } = element.config;
  const sw = strokeWidth;
  const maxInset = Math.max(0, Math.min(pw, ph) / 2 - sw / 2);
  const ins = Math.min(Math.max(0, inset), maxInset);
  const innerW = Math.max(0, pw - 2 * ins - sw);
  const innerH = Math.max(0, ph - 2 * ins - sw);
  const maxR = Math.max(0, Math.min(innerW, innerH) / 2);
  const rx = Math.min(Math.max(0, borderRadius), maxR);
  const x = ins + sw / 2;
  const y = ins + sw / 2;

  const handleStrokePointerDown = useCallback(
    (event: ReactPointerEvent<SVGRectElement>) => {
      onStrokePointerDown?.(event);
    },
    [onStrokePointerDown],
  );

  return (
    <svg
      className="block h-full w-full"
      viewBox={`0 0 ${pw} ${ph}`}
      preserveAspectRatio="none"
      style={{ pointerEvents: "none" }}
    >
      <rect
        x={x}
        y={y}
        width={innerW}
        height={innerH}
        rx={rx}
        ry={rx}
        fill="none"
        stroke={color}
        strokeWidth={sw}
        style={{ pointerEvents: "stroke", cursor: "default" }}
        onPointerDown={handleStrokePointerDown}
      />
    </svg>
  );
}

function DividerPreview({ element }: { element: DividerElement }) {
  const w = Math.max(1, element.width);
  const h = Math.max(1, element.height);
  const color = element.config.color;
  const opacity = (element.config.opacity ?? 100) / 100;
  const lineStyle = element.config.lineStyle === "dashed" ? "dashed" : "solid";
  const r = Math.min(w, h) / 2;

  if (lineStyle === "solid") {
    return (
      <svg width="100%" height="100%" className="block" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
        <title>{element.name}</title>
        <rect x={0} y={0} width={w} height={h} rx={r} ry={r} fill={color} opacity={opacity} />
      </svg>
    );
  }

  const cy = h / 2;
  const dash = Math.max(3, w * 0.08);
  const gap = Math.max(2, dash * 0.45);

  return (
    <svg width="100%" height="100%" className="block" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <title>{element.name}</title>
      <line
        x1={r}
        y1={cy}
        x2={w - r}
        y2={cy}
        stroke={color}
        strokeWidth={h}
        strokeLinecap="round"
        strokeDasharray={`${dash} ${gap}`}
        opacity={opacity}
      />
    </svg>
  );
}

function TextPreview({ element, layoutZoom }: { element: TextElement; layoutZoom: number }) {
  const pad = 8 * layoutZoom;

  return (
    <div
      className={cn(
        "w-full h-full flex whitespace-pre-wrap",
        element.config.align === "left"
          ? "items-start justify-start"
          : element.config.align === "right"
            ? "items-start justify-end"
            : "items-start justify-center",
      )}
      style={{
        color: element.config.color,
        fontFamily: element.config.fontFamily,
        fontSize: `${element.config.fontSize * layoutZoom}px`,
        textAlign: element.config.align,
        padding: `${pad}px`,
      }}
    >
      {element.config.text}
    </div>
  );
}

function CoordinatesPreview({ element, layoutZoom }: { element: CoordinatesElement; layoutZoom: number }) {
  const pad = 8 * layoutZoom;
  const label = formatCoordinatesLabel(element.config.lat, element.config.lon);

  return (
    <div
      className={cn(
        "w-full h-full flex whitespace-pre-wrap",
        element.config.align === "left"
          ? "items-start justify-start"
          : element.config.align === "right"
            ? "items-start justify-end"
            : "items-start justify-center",
      )}
      style={{
        color: element.config.color,
        fontFamily: element.config.fontFamily,
        fontSize: `${element.config.fontSize * layoutZoom}px`,
        textAlign: element.config.align,
        padding: `${pad}px`,
      }}
    >
      {label}
    </div>
  );
}
