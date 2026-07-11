import { ProjectElementType } from "@/server/modules/common/enums";
import { DEFAULT_DIVIDER_PATTERN } from "@/shared/lib/divider-type";
import { STAR_MAP_DEFAULTS } from "@/shared/lib/star-map-config";

import type { ProjectElementInput } from "./types";

type StarterCanvas = {
  height: number;
  width: number;
};

/** Layout reference size for the default A3 starter poster (3508×4961 px @ 300 dpi). */
export const STARTER_TEMPLATE_BASE_WIDTH = 3508;
export const STARTER_TEMPLATE_BASE_HEIGHT = 4961;

export const DEFAULT_STARTER_POSTER_BACKGROUND = {
  color: "#ffffff",
  imageId: null,
  objectFit: "cover" as const,
  objectPosition: "center",
  imageVisible: true,
};

const STARTER_MAP_LABEL_FONT_FAMILY = "Inter, system-ui, sans-serif";

const STARTER_MAP_LABEL_LAYER_STYLE = {
  color: "#000000",
  fontFamily: STARTER_MAP_LABEL_FONT_FAMILY,
  fontSize: 11,
  fontWeight: 400,
} as const;

/** Star-map theme for the white-poster / black-map starter layout. */
export const DEFAULT_STARTER_MAP_THEME = {
  layers: {
    background: { fill: "#000000" },
    grid: { stroke: "#ffffff", strokeWidth: 0.6 },
    stars: { fill: "#ffffff" },
    "milky-way": { fill: "#ffffff", fillOpacity: 0.85 },
    "milky-way-bg": { fill: "#000000", fillOpacity: 1 },
    "const-lines": { stroke: "#000000", strokeWidth: 0.8 },
    "const-boundaries": { stroke: "#000000", strokeWidth: 0.4 },
    "plane-equatorial": { stroke: "#000000", strokeWidth: 1.3 },
    "plane-ecliptic": { stroke: "#000000", strokeWidth: 1.3 },
    "plane-galactic": { stroke: "#000000", strokeWidth: 1.3 },
    "plane-supergalactic": { stroke: "#000000", strokeWidth: 1.3 },
    "star-names": { ...STARTER_MAP_LABEL_LAYER_STYLE },
    "star-designations": { ...STARTER_MAP_LABEL_LAYER_STYLE },
    "const-names": { ...STARTER_MAP_LABEL_LAYER_STYLE },
    "planet-names": { ...STARTER_MAP_LABEL_LAYER_STYLE },
    "dso-names": { ...STARTER_MAP_LABEL_LAYER_STYLE },
    "grid-values-lon": { ...STARTER_MAP_LABEL_LAYER_STYLE },
    "grid-values-lat": { ...STARTER_MAP_LABEL_LAYER_STYLE },
    planets: { fill: "#ffffff" },
    dsos: { fill: "#ffffff" },
    "map-border": { stroke: "#000000" },
  },
};

function scaleX(value: number, canvasWidth: number): number {
  return Math.round((value / STARTER_TEMPLATE_BASE_WIDTH) * canvasWidth);
}

function scaleY(value: number, canvasHeight: number): number {
  return Math.round((value / STARTER_TEMPLATE_BASE_HEIGHT) * canvasHeight);
}

function scaleFont(value: number, canvas: StarterCanvas): number {
  const sx = canvas.width / STARTER_TEMPLATE_BASE_WIDTH;
  const sy = canvas.height / STARTER_TEMPLATE_BASE_HEIGHT;

  return Math.round(value * Math.sqrt(sx * sy));
}

export function buildStarterElementInputs(canvas: StarterCanvas): ProjectElementInput[] {
  const today = new Date().toISOString().slice(0, 10);
  const mapSize = Math.round(canvas.width * 0.7);

  return [
    {
      type: ProjectElementType.StarMap,
      name: "Star map",
      x: scaleX(527, canvas.width),
      y: scaleY(636, canvas.height),
      width: mapSize,
      height: mapSize,
      config: {
        ...STAR_MAP_DEFAULTS,
        date: today,
        starColor: "#ffffff",
        backgroundColor: "#000000",
        width: mapSize,
        mapRingFrames: [],
        mapTheme: DEFAULT_STARTER_MAP_THEME,
      },
    },
    {
      type: ProjectElementType.Date,
      name: "Date",
      x: scaleX(858, canvas.width),
      y: scaleY(4550, canvas.height),
      width: scaleX(1793, canvas.width),
      height: scaleY(248, canvas.height),
      config: {
        date: today,
        format: "long",
        dateTimeSeparator: "space",
        showDate: true,
        showTime: true,
        color: "#000000",
        fontFamily: "Georgia",
        fontSize: scaleFont(136, canvas),
        fontWeight: 600,
      },
    },
    {
      type: ProjectElementType.Divider,
      name: "Divider",
      x: scaleX(346, canvas.width),
      y: scaleY(3527, canvas.height),
      width: scaleX(2817, canvas.width),
      height: scaleY(231, canvas.height),
      config: {
        color: "#000000",
        type: "custom-shape",
        opacity: 100,
        pattern: { ...DEFAULT_DIVIDER_PATTERN },
        customShape: { kind: "builtin", builtinId: "floral-scroll-b" },
      },
    },
    {
      type: ProjectElementType.Text,
      name: "Text",
      x: scaleX(624, canvas.width),
      y: scaleY(4024, canvas.height),
      width: scaleX(2261, canvas.width),
      height: scaleY(496, canvas.height),
      config: {
        text: "A day written in the stars",
        color: "#000000",
        fontFamily: "Inter",
        fontSize: scaleFont(128, canvas),
        align: "center",
      },
    },
    {
      type: ProjectElementType.CanvasFrame,
      name: "Canvas frame",
      x: 0,
      y: 0,
      width: canvas.width,
      height: canvas.height,
      config: {
        color: "#000000",
        strokeWidth: scaleFont(35, canvas),
        inset: scaleX(140, canvas.width),
        borderRadius: 0,
      },
    },
  ];
}
