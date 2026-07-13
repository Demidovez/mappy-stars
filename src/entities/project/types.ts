import type { CanvasFramePattern, CanvasFrameType } from "@/shared/lib/canvas-frame-type";
import type { CoordinateInputFormat } from "@/shared/lib/coordinate-input-format";
import type { DividerCustomShapeSource } from "@/shared/lib/divider-shapes/custom-shape";
import type { DividerPattern, DividerType } from "@/shared/lib/divider-type";
import type { PosterSizePresetId } from "@/shared/lib/export-credit-pricing";
import type { CoordinateFormat, LocationDescriptionSeparator } from "@/shared/lib/format-coordinates";
import type { FrameShapeSource } from "@/shared/lib/frame-shape/source";
import type { PosterBackgroundObjectFit, PosterBackgroundObjectPosition } from "@/shared/lib/poster-background";

export type ElementType = "canvas-frame" | "coordinates" | "date" | "divider" | "image" | "star-map" | "text";

export type StarMapRingLineStyle = "dashed" | "dotted" | "solid";

/** Decorative rings around the star map; part of element config (not canvas-frame). */
export interface StarMapRingFrame {
  color: string;
  id: string;
  inset: number;
  lineStyle: StarMapRingLineStyle;
  name: string;
  strokeWidth: number;
}

export interface MapLayerStyle {
  color?: string;
  fill?: string;
  fillOpacity?: number;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number | string;
  stroke?: string;
  strokeWidth?: number;
}

export interface MapTheme {
  layers: Record<string, MapLayerStyle>;
}

export interface StarMapConfig {
  backgroundColor: string;
  /** How coordinates are entered in the inspector. */
  coordinateInputFormat: CoordinateInputFormat;
  date: string;
  lang: string;
  lat: number;
  lon: number;
  mapRingFrames: StarMapRingFrame[];
  mapTheme: MapTheme;
  shape: "circle" | "rect";
  showConstellationBoundaries: boolean;
  showConstellationLines: boolean;
  showConstellationNames: boolean;
  showDSONames: boolean;
  showDSOs: boolean;
  showEclipticLine: boolean;
  showEquatorialLine: boolean;
  showGalacticPlane: boolean;
  showGrid: boolean;
  showMilkyWay: boolean;
  showPlanetNames: boolean;
  showPlanets: boolean;
  showStarNames: boolean;
  showStars: boolean;
  showSupergalacticPlane: boolean;
  starColor: string;
  time: string;
  timezone: number;
  useSpectralColors: boolean;
  width: number;
  /** Label from the location search autocomplete (Geoapify). */
  locationLabel?: string;
}

export type TextAlign = "center" | "justify" | "left" | "right";
export type TextVerticalAlign = "bottom" | "middle" | "top";

export interface DateConfig {
  color: string;
  date: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  format:
    | "day-month-dotted"
    | "day-month-long"
    | "day-month-numeric"
    | "day-month-short"
    | "iso"
    | "long"
    | "numeric"
    | "short";
  align?: TextAlign;
  dateTimeSeparator?: "newline" | "pipe" | "space" | "time-parentheses";
  letterSpacing?: number;
  lineHeight?: number;
  showDate?: boolean;
  showTime?: boolean;
  /** `null` selects the first Star map; an ID selects that specific map. */
  starMapSourceElementId?: null | string;
  verticalAlign?: TextVerticalAlign;
}

export type {
  CanvasFramePattern,
  CanvasFrameType,
  DividerCustomShapeSource,
  DividerPattern,
  DividerType,
  FrameShapeSource,
};

export interface DividerConfig {
  color: string;
  /** 0–100 */
  opacity: number;
  pattern: DividerPattern;
  type: DividerType;
  customShape?: DividerCustomShapeSource;
}

export interface TextConfig {
  align: TextAlign;
  color: string;
  fontFamily: string;
  fontSize: number;
  text: string;
  /** CSS font-weight (100–900). */
  fontWeight?: number;
  /** Poster-space px added to default glyph spacing. */
  letterSpacing?: number;
  /** Unitless line-height multiplier (e.g. 1.2). */
  lineHeight?: number;
  verticalAlign?: TextVerticalAlign;
}

/** Latitude/longitude label; typography matches {@link TextConfig}. */
export interface CoordinatesConfig {
  align: TextAlign;
  color: string;
  fontFamily: string;
  fontSize: number;
  lat: number;
  lon: number;
  fontWeight?: number;
  /** Default is decimal degrees in two lines. */
  format?: CoordinateFormat;
  letterSpacing?: number;
  lineHeight?: number;
  locationDescription?: string;
  /** Default is a new line between the location and coordinates. */
  locationSeparator?: LocationDescriptionSeparator;
  showCoordinates?: boolean;
  showLocation?: boolean;
  /** `null` selects the first Star map; an ID selects that specific map. */
  starMapSourceElementId?: null | string;
  /** When true, location text comes from the linked star map search label. */
  useStarMapLocationLabel?: boolean;
  verticalAlign?: TextVerticalAlign;
}

/** Decorative frame along the poster inner edge; position is always full-canvas. */
export interface CanvasFrameConfig {
  /** Corner roundness 0–100 (% of max corner radius for the frame rect). */
  borderRadius: number;
  color: string;
  /** Distance from poster edge to the outer side of the stroke. */
  inset: number;
  /** 0–100 */
  opacity: number;
  pattern: CanvasFramePattern;
  strokeWidth: number;
  type: CanvasFrameType;
  /** Present when `borderRadius` is stored as percent; legacy configs omit this and used poster px. */
  borderRadiusUnit?: "percent";
  nineSlice?: FrameShapeSource;
}

/** User gallery raster; `userImageId` is empty until the user picks an image in the inspector (canvas shows a built-in placeholder meanwhile). */
export interface ImageConfig {
  objectFit: PosterBackgroundObjectFit;
  objectPosition: PosterBackgroundObjectPosition;
  userImageId: string;
}

export interface BaseEditorElement<TConfig> {
  config: TConfig;
  height: number;
  id: string;
  layerOrder: number;
  locked: boolean;
  name: string;
  rotation: number;
  type: ElementType;
  /** When false, the layer is omitted from the canvas and export; default true. */
  visible: boolean;
  width: number;
  x: number;
  y: number;
  projectId?: string;
}

export type StarMapElement = BaseEditorElement<StarMapConfig> & {
  type: "star-map";
};

export type DateElement = BaseEditorElement<DateConfig> & {
  type: "date";
};

export type DividerElement = BaseEditorElement<DividerConfig> & {
  type: "divider";
};

export type TextElement = BaseEditorElement<TextConfig> & {
  type: "text";
};

export type CoordinatesElement = BaseEditorElement<CoordinatesConfig> & {
  type: "coordinates";
};

export type CanvasFrameElement = BaseEditorElement<CanvasFrameConfig> & {
  type: "canvas-frame";
};

export type ImageElement = BaseEditorElement<ImageConfig> & {
  type: "image";
};

export type EditorElement =
  | CanvasFrameElement
  | CoordinatesElement
  | DateElement
  | DividerElement
  | ImageElement
  | StarMapElement
  | TextElement;

export interface PosterBackground {
  color: string;
  imageId: null | string;
  imageVisible: boolean;
  objectFit: PosterBackgroundObjectFit;
  objectPosition: PosterBackgroundObjectPosition;
}

export type PosterBackgroundField = "color" | "imageId" | "imageVisible" | "objectFit" | "objectPosition";

export interface ProjectConfig {
  background: PosterBackground;
  elements: EditorElement[];
  height: number;
  posterSizePresetId: PosterSizePresetId;
  version: 1;
  width: number;
}

export interface EditorProject {
  config: ProjectConfig;
  id: string;
  name: string;
  createdAt?: string;
  /** Fingerprint of render-relevant config; returned by editor-state GET/PUT only. */
  exportContentSignature?: string;
  /** Formats with a reusable completed export for the current saved state (editor-state GET/PUT only). */
  reusableExportFormats?: ReadonlyArray<"pdf" | "png">;
  updatedAt?: string;
}

export interface ProjectSummary {
  backgroundColor: string;
  createdAt: string;
  elementCount: number;
  height: number;
  id: string;
  /** Last editor autosave timestamp; falls back to {@link updatedAt} when null. */
  lastSavedAt: null | string;
  name: string;
  starMapDate: null | string;
  starMapLat: null | number;
  starMapLon: null | number;
  /** SHA-256 of render-relevant config; used to bust project-card preview cache. */
  thumbContentSignature: null | string;
  updatedAt: string;
  width: number;
}

export interface ExportJob {
  createdAt: string;
  errorMessage: null | string;
  fileName: null | string;
  format: "pdf" | "png";
  id: string;
  mimeType: null | string;
  projectId: string;
  status: "completed" | "failed" | "processing";
  updatedAt: string;
  /** Present on POST /exports/projects/:id/jobs when an existing artifact is returned without charging. */
  reused?: boolean;
}
