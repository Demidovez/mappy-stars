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

/** Decorative rings around the star map; stored inside `StarMapConfig` (not a separate layer). */
export interface StarMapRingFrame {
  id: string;
  name: string;
  color: string;
  /** Positive: inward from the reference circle; negative: outward. */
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

/** Per-layer styles for skeleton + bake (matches backend `map-theme/merge-defaults`). */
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

export interface CoordinatesConfig {
  lat: number;
  lon: number;
  color: string;
  fontFamily: string;
  fontSize: number;
  align: "left" | "center" | "right";
}

export interface CanvasFrameConfig {
  color: string;
  strokeWidth: number;
  inset: number;
  borderRadius: number;
}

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

export interface ApiUser {
  id: string;
  email: string;
  displayName: string | null;
  subscriptionTier: "FREE" | "PLUS" | "PRO";
  promoCodeActivatedAt: string | null;
  createdAt: string;
}

/** Refresh token is set only in an HttpOnly cookie; not present in JSON. */
export interface AuthResponse {
  accessToken: string;
  user: ApiUser;
}

/** Per-locale bullet lists in `changelog.json` (extend locales without schema change). */
export type ChangelogLocalizedLists = Record<string, string[]>;

export interface ChangelogRelease {
  version: string;
  fixes: ChangelogLocalizedLists;
  improvements: ChangelogLocalizedLists;
}

export interface ChangelogResponse {
  releases: ChangelogRelease[];
}

/** User-owned image in the gallery (`GET /user-images`). */
export interface UserImageSummary {
  id: string;
  displayName: string;
  mimeType: string;
  sizeBytes: number;
  widthPx: number | null;
  heightPx: number | null;
  createdAt: string;
  updatedAt: string;
}
