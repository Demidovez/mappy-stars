import {
  coerceCanvasFramePattern,
  coerceCanvasFrameType,
  DEFAULT_CANVAS_FRAME_PATTERN,
  isCanvasFrameNineSliceType,
  normalizeCanvasFrameBorderRadiusPercent,
} from "@/shared/lib/canvas-frame-type";
import { parseHexColor } from "@/shared/lib/color";
import { coerceDividerCustomShape, dividerHeightForCustomShapeWidth } from "@/shared/lib/divider-shapes/custom-shape";
import { coerceDividerPattern, coerceDividerType, DEFAULT_DIVIDER_PATTERN } from "@/shared/lib/divider-type";
import { coerceFrameShapeSource } from "@/shared/lib/frame-shape/source";
import { mergeStarMapThemeDefaults } from "@/shared/lib/map-theme-merge";
import {
  defaultImageRasterConfig,
  POSTER_BACKGROUND_OBJECT_POSITIONS,
  type PosterBackgroundObjectPosition,
} from "@/shared/lib/poster-background";
import { DEFAULT_NEW_PROJECT_POSTER_PX } from "@/shared/lib/poster-print";
import { STAR_MAP_DEFAULTS } from "@/shared/lib/star-map-config";

import {
  type CanvasFrameElement,
  type DividerElement,
  type EditorElement,
  type ElementType,
  type ImageElement,
} from "../types";

function createId() {
  return crypto.randomUUID();
}

/**
 * Uses white only on a black poster. All other poster colors receive black
 * foreground elements.
 */
export function defaultElementColorForPosterBackground(posterBackground?: string): string {
  const parsed = parseHexColor(posterBackground ?? "#ffffff");

  return parsed?.r === 0 && parsed.g === 0 && parsed.b === 0 ? "#ffffff" : "#000000";
}

/**
 * Star map fill vs poster, then star / label / object color contrasting the map interior.
 */
export function starMapDefaultColorsFromPosterBackground(posterBackground?: string): {
  mapBackground: string;
  starColor: string;
} {
  const mapBackground = defaultElementColorForPosterBackground(posterBackground);
  const starColor = defaultElementColorForPosterBackground(mapBackground);

  return { mapBackground, starColor };
}

export function coerceDividerElement(element: DividerElement): DividerElement {
  const raw = element.config as unknown as Record<string, unknown>;
  const dividerType = coerceDividerType(raw.type);
  const pattern = coerceDividerPattern(raw.pattern);

  let opacity = 100;

  if (typeof raw.opacity === "number" && Number.isFinite(raw.opacity)) {
    opacity = Math.min(100, Math.max(0, Math.round(raw.opacity)));
  }

  const color = typeof raw.color === "string" && raw.color.trim() ? raw.color.trim() : "#000000";

  const config: DividerElement["config"] = {
    color,
    type: dividerType,
    opacity,
    pattern,
  };

  if (dividerType === "custom-shape") {
    config.customShape = coerceDividerCustomShape(raw.customShape);
  }

  const width = Math.max(1, element.width);

  const height =
    dividerType === "custom-shape" && config.customShape
      ? dividerHeightForCustomShapeWidth(width, config.customShape)
      : Math.max(1, element.height);

  return {
    ...element,
    width,
    height,
    config,
  };
}

export function coerceCanvasFrameElement(element: CanvasFrameElement): CanvasFrameElement {
  const raw = element.config as unknown as Record<string, unknown>;
  const frameType = coerceCanvasFrameType(raw.type);
  const pattern = coerceCanvasFramePattern(raw.pattern);

  let opacity = 100;

  if (typeof raw.opacity === "number" && Number.isFinite(raw.opacity)) {
    opacity = Math.min(100, Math.max(0, Math.round(raw.opacity)));
  }

  const color = typeof raw.color === "string" && raw.color.trim() ? raw.color.trim() : "#000000";

  const strokeWidth =
    typeof raw.strokeWidth === "number" && Number.isFinite(raw.strokeWidth)
      ? Math.max(1, Math.round(raw.strokeWidth))
      : Math.max(1, Math.round(element.width * 0.01));

  const inset = typeof raw.inset === "number" && Number.isFinite(raw.inset) ? Math.max(0, Math.round(raw.inset)) : 0;

  const borderRadius = isCanvasFrameNineSliceType(frameType)
    ? 0
    : normalizeCanvasFrameBorderRadiusPercent(
        raw.borderRadius,
        element.width,
        element.height,
        inset,
        strokeWidth,
        raw.borderRadiusUnit,
      );

  const config: CanvasFrameElement["config"] = {
    color,
    type: frameType,
    opacity,
    pattern,
    strokeWidth,
    inset,
    borderRadius: isCanvasFrameNineSliceType(frameType) ? 0 : borderRadius,
    ...(isCanvasFrameNineSliceType(frameType) ? {} : { borderRadiusUnit: "percent" as const }),
  };

  if (isCanvasFrameNineSliceType(frameType)) {
    config.nineSlice = coerceFrameShapeSource(raw.nineSlice);
  }

  return {
    ...element,
    config,
  };
}

export function coerceImageElement(element: ImageElement): ImageElement {
  const raw = element.config as unknown as Record<string, unknown>;
  const rasterDefaults = defaultImageRasterConfig();
  const fitRaw = raw.objectFit;
  const objectFit = fitRaw === "contain" || fitRaw === "fill" ? fitRaw : rasterDefaults.objectFit;
  const posRaw = raw.objectPosition;

  const objectPosition: PosterBackgroundObjectPosition =
    typeof posRaw === "string" && (POSTER_BACKGROUND_OBJECT_POSITIONS as readonly string[]).includes(posRaw)
      ? (posRaw as PosterBackgroundObjectPosition)
      : rasterDefaults.objectPosition;

  return {
    ...element,
    config: {
      userImageId: typeof raw.userImageId === "string" ? raw.userImageId.trim() : "",
      objectFit,
      objectPosition,
    },
  };
}

function defaultNewLayerName(type: ElementType): string {
  // Typed as a full ElementType map so a new element type triggers a compile
  // error here (exhaustiveness).
  const labels: Record<ElementType, string> = {
    "star-map": "Star map",
    date: "Date",
    divider: "Divider",
    text: "Text",
    coordinates: "Coordinates",
    "canvas-frame": "Canvas frame",
    image: "Image",
  };

  return labels[type];
}

const DEFAULT_TEXT_BOX_PADDING_PX = 16;
const DEFAULT_TEXT_LINE_HEIGHT = 1.2;

function defaultTextElementSize(
  posterWidth: number,
  fontSize: number,
  characterCount: number,
  lineCount = 1,
): { height: number; width: number } {
  const contentWidth = Math.ceil(fontSize * characterCount * 0.6);
  const maxWidth = Math.max(1, posterWidth - DEFAULT_TEXT_BOX_PADDING_PX * 2);

  return {
    height: Math.ceil(fontSize * DEFAULT_TEXT_LINE_HEIGHT * lineCount) + DEFAULT_TEXT_BOX_PADDING_PX,
    width: Math.min(maxWidth, contentWidth + DEFAULT_TEXT_BOX_PADDING_PX),
  };
}

/**
 * When poster width/height change: canvas-frame fills the new poster; every other
 * layer keeps the same offset from the poster center (layout stays “center-locked”).
 */
export function syncElementsForPosterSizeChange(
  oldPosterWidth: number,
  oldPosterHeight: number,
  newPosterWidth: number,
  newPosterHeight: number,
  elements: EditorElement[],
): EditorElement[] {
  const oldCx = oldPosterWidth / 2;
  const oldCy = oldPosterHeight / 2;
  const newCx = newPosterWidth / 2;
  const newCy = newPosterHeight / 2;

  return elements.map((el) => {
    if (el.type === "canvas-frame") {
      return {
        ...el,
        x: 0,
        y: 0,
        width: newPosterWidth,
        height: newPosterHeight,
        rotation: 0,
      };
    }

    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const dx = cx - oldCx;
    const dy = cy - oldCy;

    return {
      ...el,
      x: Math.round(newCx + dx - el.width / 2),
      y: Math.round(newCy + dy - el.height / 2),
    };
  });
}

/** Keeps canvas-frame layers pinned to the full poster; call when poster size changes or loading. */
export function syncCanvasFrameLayout(
  posterWidth: number,
  posterHeight: number,
  elements: EditorElement[],
): EditorElement[] {
  return syncElementsForPosterSizeChange(posterWidth, posterHeight, posterWidth, posterHeight, elements);
}

export function createElement(
  type: ElementType,
  layerOrder: number,
  posterBackgroundColor?: string,
  posterWidth?: number,
  posterHeight?: number,
): EditorElement {
  const today = new Date().toISOString().slice(0, 10);
  const name = defaultNewLayerName(type);
  const defaultPosterWidth = posterWidth ?? DEFAULT_NEW_PROJECT_POSTER_PX.posterWidth;
  const defaultTextFontSize = Math.round((posterHeight ?? DEFAULT_NEW_PROJECT_POSTER_PX.posterHeight) * 0.03);
  const defaultDateElementSize = defaultTextElementSize(defaultPosterWidth, defaultTextFontSize, 24);
  const defaultCoordinatesElementSize = defaultTextElementSize(defaultPosterWidth, defaultTextFontSize, 11, 2);
  const defaultTextDimensions = defaultTextElementSize(defaultPosterWidth, defaultTextFontSize, 25);

  switch (type) {
    case "star-map": {
      const pw = posterWidth ?? DEFAULT_NEW_PROJECT_POSTER_PX.posterWidth;
      const mapWidth = Math.round(pw * 0.7);
      const mapHeight = mapWidth;
      const { mapBackground, starColor } = starMapDefaultColorsFromPosterBackground(posterBackgroundColor);

      return {
        id: createId(),
        type,
        name,
        layerOrder,
        x: 120,
        y: 120,
        width: mapWidth,
        height: mapHeight,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          ...STAR_MAP_DEFAULTS,
          backgroundColor: mapBackground,
          starColor,
          date: today,
          width: mapWidth,
          mapRingFrames: [],
          mapTheme: mergeStarMapThemeDefaults({
            starColor,
            backgroundColor: mapBackground,
            mapTheme: {},
          }),
        },
      };
    }

    case "date":
      return {
        id: createId(),
        type,
        name,
        layerOrder,
        x: 220,
        y: 650,
        width: defaultDateElementSize.width,
        height: defaultDateElementSize.height,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          date: today,
          format: "long",
          dateTimeSeparator: "space",
          showDate: true,
          showTime: true,
          starMapSourceElementId: null,
          color: defaultElementColorForPosterBackground(posterBackgroundColor),
          fontFamily: "Georgia",
          fontSize: defaultTextFontSize,
          fontWeight: 600,
          align: "center",
          letterSpacing: 0,
          lineHeight: 1.2,
          verticalAlign: "top",
        },
      };

    case "divider": {
      const pw = posterWidth ?? DEFAULT_NEW_PROJECT_POSTER_PX.posterWidth;
      const ph = posterHeight ?? DEFAULT_NEW_PROJECT_POSTER_PX.posterHeight;
      const margin = 24;
      const jitterAxis = (axisLen: number) => Math.floor(axisLen * (0.05 + Math.random() * 0.05));
      const widthPx = Math.round(pw * 0.5);
      const heightPx = Math.max(1, Math.round(widthPx * 0.02));

      return {
        id: createId(),
        type,
        name,
        layerOrder,
        x: margin + jitterAxis(pw),
        y: margin + jitterAxis(ph),
        width: widthPx,
        height: heightPx,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          color: defaultElementColorForPosterBackground(posterBackgroundColor),
          type: "solid",
          opacity: 100,
          pattern: { ...DEFAULT_DIVIDER_PATTERN },
        },
      };
    }

    case "canvas-frame": {
      const pw = posterWidth ?? DEFAULT_NEW_PROJECT_POSTER_PX.posterWidth;
      const ph = posterHeight ?? DEFAULT_NEW_PROJECT_POSTER_PX.posterHeight;
      const strokeWidth = Math.max(1, Math.round(pw * 0.01));
      const maxInset = Math.max(0, Math.min(pw, ph) / 2 - strokeWidth / 2);
      const rawInset = Math.round(pw * 0.04);
      const inset = Math.min(rawInset, Math.floor(maxInset));

      return {
        id: createId(),
        type: "canvas-frame",
        name,
        layerOrder,
        x: 0,
        y: 0,
        width: pw,
        height: ph,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          color: defaultElementColorForPosterBackground(posterBackgroundColor),
          strokeWidth,
          inset,
          borderRadius: 0,
          borderRadiusUnit: "percent",
          type: "solid",
          opacity: 100,
          pattern: { ...DEFAULT_CANVAS_FRAME_PATTERN },
        },
      };
    }

    case "coordinates":
      return {
        id: createId(),
        type,
        name,
        layerOrder,
        x: 200,
        y: 720,
        width: defaultCoordinatesElementSize.width,
        height: defaultCoordinatesElementSize.height,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          lat: 55.7558,
          lon: 37.6173,
          format: "decimal",
          locationDescription: "",
          useStarMapLocationLabel: false,
          locationSeparator: "newline",
          showCoordinates: true,
          showLocation: true,
          starMapSourceElementId: null,
          color: defaultElementColorForPosterBackground(posterBackgroundColor),
          fontFamily: "Inter",
          fontSize: defaultTextFontSize,
          fontWeight: 400,
          align: "center",
          letterSpacing: 0,
          lineHeight: 1.2,
          verticalAlign: "top",
        },
      };
    case "text":
      return {
        id: createId(),
        type: "text",
        name,
        layerOrder,
        x: 160,
        y: 795,
        width: defaultTextDimensions.width,
        height: defaultTextDimensions.height,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          text: "A day written in the stars",
          color: defaultElementColorForPosterBackground(posterBackgroundColor),
          fontFamily: "Inter",
          fontSize: defaultTextFontSize,
          fontWeight: 400,
          align: "center",
          verticalAlign: "top",
          letterSpacing: 0,
          lineHeight: 1.2,
        },
      };

    case "image": {
      const pw = posterWidth ?? DEFAULT_NEW_PROJECT_POSTER_PX.posterWidth;
      const ph = posterHeight ?? DEFAULT_NEW_PROJECT_POSTER_PX.posterHeight;
      const w = Math.round(Math.min(pw, ph) * 0.35);
      const h = w;
      const raster = defaultImageRasterConfig();

      return {
        id: createId(),
        type: "image",
        name,
        layerOrder,
        x: Math.round((pw - w) / 2),
        y: Math.round((ph - h) / 2),
        width: w,
        height: h,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          userImageId: "",
          objectFit: raster.objectFit,
          objectPosition: raster.objectPosition,
        },
      };
    }

    default: {
      const _exhaustive: never = type;

      return _exhaustive;
    }
  }
}

export function normalizeElementsOrder(elements: EditorElement[]): EditorElement[] {
  return elements.map((element, index) => ({
    ...element,
    layerOrder: index,
  }));
}
