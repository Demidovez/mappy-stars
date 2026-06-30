import type { DividerLineStyle, DividerPattern } from "@/shared/lib/divider-line-style";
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
}

export interface DateConfig {
  color: string;
  date: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  format: "long" | "numeric" | "short";
}

export type { DividerLineStyle, DividerPattern };

export interface DividerConfig {
  color: string;
  lineStyle: DividerLineStyle;
  /** 0–100 */
  opacity: number;
  pattern: DividerPattern;
}

export interface TextConfig {
  align: "center" | "left" | "right";
  color: string;
  fontFamily: string;
  fontSize: number;
  text: string;
}

/** Latitude/longitude label; typography matches {@link TextConfig} (more fields later). */
export interface CoordinatesConfig {
  align: "center" | "left" | "right";
  color: string;
  fontFamily: string;
  fontSize: number;
  lat: number;
  lon: number;
}

/** Decorative frame along the poster inner edge; position is always full-canvas. */
export interface CanvasFrameConfig {
  borderRadius: number;
  color: string;
  /** Distance from poster edge to the outer side of the stroke. */
  inset: number;
  strokeWidth: number;
}

/** User gallery raster; `userImageId` is empty until the user picks an image in the inspector. */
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

export interface EditorProject {
  backgroundColor: string;
  elements: EditorElement[];
  id: string;
  name: string;
  /** When false, image id is kept but not drawn on canvas or export. */
  posterBackgroundImageVisible: boolean;
  posterBackgroundObjectFit: PosterBackgroundObjectFit;
  posterBackgroundObjectPosition: PosterBackgroundObjectPosition;
  posterBackgroundUserImageId: null | string;
  posterHeight: number;
  posterWidth: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectSummary {
  backgroundColor: string;
  createdAt: string;
  elementCount: number;
  id: string;
  name: string;
  posterHeight: number;
  posterWidth: number;
  starMapDate: null | string;
  starMapLat: null | number;
  starMapLon: null | number;
  updatedAt: string;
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
}
