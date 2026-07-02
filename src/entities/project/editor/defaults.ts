import { parseHexColor } from "@/shared/lib/color";
import { coerceDividerCustomShape, dividerHeightForCustomShapeWidth } from "@/shared/lib/divider-shapes/custom-shape";
import { coerceDividerPattern, coerceDividerType, DEFAULT_DIVIDER_PATTERN } from "@/shared/lib/divider-type";
import { dictionaries, type Locale } from "@/shared/lib/i18n/dictionaries";
import { mergeStarMapThemeDefaults } from "@/shared/lib/map-theme-merge";
import {
  defaultImageRasterConfig,
  POSTER_BACKGROUND_OBJECT_POSITIONS,
  type PosterBackgroundObjectPosition,
} from "@/shared/lib/poster-background";
import { DEFAULT_NEW_PROJECT_POSTER_PX } from "@/shared/lib/poster-print";

import { type DividerElement, type EditorElement, type ElementType, type ImageElement } from "../types";

function createId() {
  return crypto.randomUUID();
}

export function dividerAutoStrokeColorForPosterBackground(posterBackground?: string): string {
  const parsed = parseHexColor(posterBackground ?? "#ffffff");

  if (!parsed) {
    return "#000000";
  }

  const l = (0.299 * parsed.r + 0.587 * parsed.g + 0.114 * parsed.b) / 255;

  return l < 0.2 ? "#ffffff" : "#000000";
}

/**
 * Star map fill vs poster (same luminance rule as {@link dividerAutoStrokeColorForPosterBackground}),
 * then star / label / object color contrasting the map interior.
 */
export function starMapDefaultColorsFromPosterBackground(posterBackground?: string): {
  mapBackground: string;
  starColor: string;
} {
  const mapBackground = dividerAutoStrokeColorForPosterBackground(posterBackground);
  const starColor = dividerAutoStrokeColorForPosterBackground(mapBackground);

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

function defaultNewLayerName(type: ElementType, locale: Locale): string {
  const row = dictionaries[locale];

  // Typed as a full ElementType map so a new element type triggers a compile
  // error here (exhaustiveness), while tolerating a missing dictionary entry.
  const labels: Record<ElementType, string | undefined> = {
    "star-map": row.addStarMap,
    date: row.addDate,
    divider: row.addDivider,
    text: row.addText,
    coordinates: row.addCoordinates,
    "canvas-frame": row.addCanvasFrame,
    image: row.addImage,
  };

  return labels[type] ?? type;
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
  locale: Locale,
  posterBackgroundColor?: string,
  posterWidth?: number,
  posterHeight?: number,
): EditorElement {
  const today = new Date().toISOString().slice(0, 10);
  const name = defaultNewLayerName(type, locale);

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
          backgroundColor: mapBackground,
          starColor,
          date: today,
          time: "00:00:00",
          lat: 55.7558,
          lon: 37.6173,
          lang: "en",
          showEquatorialLine: false,
          showGalacticPlane: false,
          showEclipticLine: false,
          showSupergalacticPlane: false,
          showMilkyWay: true,
          showGrid: true,
          showPlanets: true,
          showStars: true,
          showStarNames: true,
          showPlanetNames: true,
          showDSOs: false,
          showDSONames: false,
          showConstellationLines: true,
          showConstellationNames: true,
          showConstellationBoundaries: false,
          width: mapWidth,
          shape: "circle",
          useSpectralColors: false,
          timezone: 3,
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
        width: 460,
        height: 60,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          date: today,
          format: "long",
          color: "#f8fafc",
          fontFamily: "Georgia",
          fontSize: 34,
          fontWeight: 600,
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
          color: dividerAutoStrokeColorForPosterBackground(posterBackgroundColor),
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
          color: dividerAutoStrokeColorForPosterBackground(posterBackgroundColor),
          strokeWidth,
          inset,
          borderRadius: 0,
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
        width: 480,
        height: 72,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          lat: 55.7558,
          lon: 37.6173,
          color: "#e2e8f0",
          fontFamily: "Inter",
          fontSize: 28,
          align: "center",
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
        width: 580,
        height: 120,
        rotation: 0,
        locked: false,
        visible: true,
        config: {
          text: "A day written in the stars",
          color: "#e2e8f0",
          fontFamily: "Inter",
          fontSize: 32,
          align: "center",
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
