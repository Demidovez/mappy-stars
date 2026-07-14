import type { PosterBackgroundObjectFit, PosterBackgroundObjectPosition } from "../lib/poster-background";
import type { CanvasFramePattern, CanvasFrameType } from "@/shared/lib/canvas-frame-type";
import type { CoordinateInputFormat } from "@/shared/lib/coordinate-input-format";
import type { DividerPattern, DividerType } from "@/shared/lib/divider-type";
import type { CoordinateFormat, LocationDescriptionSeparator } from "@/shared/lib/format-coordinates";
import type { FrameShapeSource } from "@/shared/lib/frame-shape/source";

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

export type { CanvasFramePattern, CanvasFrameType, DividerPattern, DividerType, FrameShapeSource };

export interface DividerConfig {
  color: string;
  /** 0–100 */
  opacity: number;
  pattern: DividerPattern;
  type: DividerType;
}

export interface TextConfig {
  align: TextAlign;
  color: string;
  fontFamily: string;
  fontSize: number;
  text: string;
  fontWeight?: number;
  letterSpacing?: number;
  lineHeight?: number;
  verticalAlign?: TextVerticalAlign;
}

export interface CoordinatesConfig {
  align: TextAlign;
  color: string;
  fontFamily: string;
  fontSize: number;
  lat: number;
  lon: number;
  fontWeight?: number;
  format?: CoordinateFormat;
  letterSpacing?: number;
  lineHeight?: number;
  locationDescription?: string;
  locationSeparator?: LocationDescriptionSeparator;
  showCoordinates?: boolean;
  showLocation?: boolean;
  /** `null` selects the first Star map; an ID selects that specific map. */
  starMapSourceElementId?: null | string;
  useStarMapLocationLabel?: boolean;
  verticalAlign?: TextVerticalAlign;
}

export interface CanvasFrameConfig {
  /** Corner roundness 0–100 (% of max corner radius for the frame rect). */
  borderRadius: number;
  color: string;
  inset: number;
  opacity: number;
  pattern: CanvasFramePattern;
  strokeWidth: number;
  type: CanvasFrameType;
  borderRadiusUnit?: "percent";
  nineSlice?: FrameShapeSource;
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

export type { EditorProject, PosterBackground, ProjectConfig, ProjectSummary } from "@/entities/project/types";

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

export interface ProjectTemplateSummary {
  description: string;
  id: string;
  name: string;
  previewUrl: string;
  thumbUrl: string;
}

export interface AdminProjectTemplate extends ProjectTemplateSummary {
  disabled: boolean;
  sourceProjectId: string;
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
  subscriptionTier: "FREE" | "PLUS";
}

export interface OtpSendResponse {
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
