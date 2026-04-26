import type {
  PosterBackgroundObjectFit,
  PosterBackgroundObjectPosition,
} from "@/shared/lib/poster-background";

export type ElementType =
  | "star-map"
  | "date"
  | "divider"
  | "text"
  | "coordinates"
  | "canvas-frame"
  | "image";

export type StarMapRingLineStyle = "solid" | "dashed" | "dotted";

/** Decorative rings around the star map; part of element config (not canvas-frame). */
export interface StarMapRingFrame {
  id: string;
  name: string;
  color: string;
  inset: number;
  strokeWidth: number;
  lineStyle: StarMapRingLineStyle;
}

export interface MapLayerStyle {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string | number;
  fillOpacity?: number;
  color?: string;
}

export interface MapTheme {
  layers: Record<string, MapLayerStyle>;
}

export interface StarMapConfig {
  date: string;
  time: string;
  lat: number;
  lon: number;
  lang: string;
  showEquatorialLine: boolean;
  showGalacticPlane: boolean;
  showEclipticLine: boolean;
  showSupergalacticPlane: boolean;
  showMilkyWay: boolean;
  showGrid: boolean;
  showPlanets: boolean;
  showStars: boolean;
  showStarNames: boolean;
  showPlanetNames: boolean;
  showDSOs: boolean;
  showDSONames: boolean;
  showConstellationLines: boolean;
  showConstellationNames: boolean;
  showConstellationBoundaries: boolean;
  width: number;
  shape: "circle" | "rect";
  starColor: string;
  backgroundColor: string;
  useSpectralColors: boolean;
  timezone: number;
  mapRingFrames: StarMapRingFrame[];
  mapTheme: MapTheme;
}

export interface DateConfig {
  date: string;
  format: "long" | "short" | "numeric";
  color: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
}

export type DividerLineStyle = "solid" | "dashed";

export interface DividerConfig {
  color: string;
  lineStyle: DividerLineStyle;
  /** 0–100 */
  opacity: number;
}

export interface TextConfig {
  text: string;
  color: string;
  fontFamily: string;
  fontSize: number;
  align: "left" | "center" | "right";
}

/** Latitude/longitude label; typography matches {@link TextConfig} (more fields later). */
export interface CoordinatesConfig {
  lat: number;
  lon: number;
  color: string;
  fontFamily: string;
  fontSize: number;
  align: "left" | "center" | "right";
}

/** Decorative frame along the poster inner edge; position is always full-canvas. */
export interface CanvasFrameConfig {
  color: string;
  strokeWidth: number;
  /** Distance from poster edge to the outer side of the stroke. */
  inset: number;
  borderRadius: number;
}

/** User gallery raster; `userImageId` is empty until the user picks an image in the inspector. */
export interface ImageConfig {
  userImageId: string;
  objectFit: PosterBackgroundObjectFit;
  objectPosition: PosterBackgroundObjectPosition;
}

export interface BaseEditorElement<TConfig> {
  id: string;
  type: ElementType;
  name: string;
  layerOrder: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  locked: boolean;
  /** When false, the layer is omitted from the canvas and export; default true. */
  visible: boolean;
  projectId?: string;
  config: TConfig;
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
  | StarMapElement
  | DateElement
  | DividerElement
  | TextElement
  | CoordinatesElement
  | CanvasFrameElement
  | ImageElement;

export interface EditorProject {
  id: string;
  name: string;
  description: string | null;
  posterWidth: number;
  posterHeight: number;
  backgroundColor: string;
  posterBackgroundUserImageId: string | null;
  posterBackgroundObjectFit: PosterBackgroundObjectFit;
  posterBackgroundObjectPosition: PosterBackgroundObjectPosition;
  /** When false, image id is kept but not drawn on canvas or export. */
  posterBackgroundImageVisible: boolean;
  elements: EditorElement[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  description: string | null;
  posterWidth: number;
  posterHeight: number;
  backgroundColor: string;
  elementCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ExportJob {
  id: string;
  projectId: string;
  format: "png" | "pdf";
  status: "processing" | "completed" | "failed";
  fileName: string | null;
  mimeType: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}
