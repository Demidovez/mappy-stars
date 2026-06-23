import type { PosterBackgroundObjectFit, PosterBackgroundObjectPosition } from "../lib/poster-background";

export type ElementType = "canvas-frame" | "coordinates" | "date" | "divider" | "image" | "star-map" | "text";

export type StarMapRingLineStyle = "dashed" | "dotted" | "solid";

/** Decorative rings around the star map; stored inside `StarMapConfig` (not a separate layer). */
export interface StarMapRingFrame {
  color: string;
  id: string;
  /** Positive: inward from the reference circle; negative: outward. */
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

/** Per-layer styles for skeleton + bake (matches backend `map-theme/merge-defaults`). */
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

export type DividerLineStyle = "dashed" | "solid";

export interface DividerConfig {
  color: string;
  lineStyle: DividerLineStyle;
  /** 0–100 */
  opacity: number;
}

export interface TextConfig {
  align: "center" | "left" | "right";
  color: string;
  fontFamily: string;
  fontSize: number;
  text: string;
}

export interface CoordinatesConfig {
  align: "center" | "left" | "right";
  color: string;
  fontFamily: string;
  fontSize: number;
  lat: number;
  lon: number;
}

export interface CanvasFrameConfig {
  borderRadius: number;
  color: string;
  inset: number;
  strokeWidth: number;
}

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
  description: null | string;
  elements: EditorElement[];
  id: string;
  name: string;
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
  description: null | string;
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

export interface ApiUser {
  avatarColor: null | string;
  avatarUrl: null | string;
  createdAt: string;
  credits: number;
  displayName: null | string;
  email: string;
  emailVerified: boolean;
  id: string;
  promoCodeActivatedAt: null | string;
  subscriptionTier: "FREE" | "PLUS" | "PRO";
}

export interface OtpSendResponse {
  accountExists: boolean;
  email: string;
  otpSent: true;
  userId: string;
}

export interface AuthOutcome {
  existingAccount?: boolean;
  nameUpdated?: boolean;
  needsProfileName?: boolean;
}

/** Refresh token is set only in an HttpOnly cookie; not present in JSON. */
export interface AuthResponse {
  accessToken: string;
  user: ApiUser;
  authOutcome?: AuthOutcome;
}

/** Per-locale bullet lists in `changelog.json` (extend locales without schema change). */
export type ChangelogLocalizedLists = Record<string, string[]>;

export interface ChangelogRelease {
  fixes: ChangelogLocalizedLists;
  improvements: ChangelogLocalizedLists;
  version: string;
}

export interface ChangelogResponse {
  releases: ChangelogRelease[];
}

/** User-owned image in the gallery (`GET /user-images`). */
export interface UserImageSummary {
  createdAt: string;
  displayName: string;
  heightPx: null | number;
  id: string;
  mimeType: string;
  sizeBytes: number;
  updatedAt: string;
  widthPx: null | number;
}
