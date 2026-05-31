import { createHash } from "node:crypto";

type StarMapElementLike = { config?: Record<string, unknown> } | null;

/**
 * Fixed raster width passed to the star-map renderer for every render.
 * SVG is vector — clients scale to element.width/height (editor, export <image>).
 */
export const STAR_MAP_SERVICE_MASTER_WIDTH_PX = 600;

export type StarMapGeometry = {
  date: string;
  time: string;
  lat: number;
  lon: number;
  timezone: number;
  shape: "circle" | "rect";
  width: number;
  lang: string;
};

export function resolveStarMapGeometry(
  merged: Record<string, unknown>,
  _element: StarMapElementLike,
): StarMapGeometry {
  const width = STAR_MAP_SERVICE_MASTER_WIDTH_PX;

  const today = new Date().toISOString().slice(0, 10);
  const date =
    typeof merged.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(merged.date)
      ? merged.date
      : today;
  const time =
    typeof merged.time === "string" && /^\d{2}:\d{2}/.test(merged.time)
      ? merged.time.length === 5
        ? `${merged.time}:00`
        : merged.time
      : "21:00:00";

  const latN = Number(merged.lat);
  const lonN = Number(merged.lon);
  const lat = Number.isFinite(latN) ? latN : 55.7558;
  const lon = Number.isFinite(lonN) ? lonN : 37.6173;

  const tzN = Number(merged.timezone);
  const timezone = Number.isFinite(tzN) ? tzN : 3;

  const shape =
    merged.shape === "rect" || merged.shape === "square" ? "rect" : "circle";

  const lang = typeof merged.lang === "string" ? merged.lang : "ru";

  return { date, time, lat, lon, timezone, shape, width, lang };
}

export function hashStarMapGeometry(geo: StarMapGeometry): string {
  return createHash("sha256").update(JSON.stringify(geo)).digest("hex");
}

/**
 * Payload for the star-map renderer: rich skeleton, neutral colors — styling
 * is applied in `bakeStarMapSkeleton`.
 */
export function buildStarMapServicePayload(
  merged: Record<string, unknown>,
  element: StarMapElementLike,
): Record<string, unknown> {
  const geo = resolveStarMapGeometry(merged, element);

  return {
    date: geo.date,
    time: geo.time,
    lat: geo.lat,
    lon: geo.lon,
    timezone: geo.timezone,
    lang: geo.lang,
    showEquatorialLine: true,
    showGalacticPlane: false,
    showEclipticLine: false,
    showSupergalacticPlane: false,
    showMilkyWay: true,
    showGrid: true,
    showPlanets: true,
    showStars: true,
    showStarNames: true,
    showPlanetNames: true,
    showDSOs: true,
    showDSONames: true,
    showConstellationLines: true,
    showConstellationNames: true,
    showConstellationBoundaries: true,
    showSun: true,
    showMoon: true,
    width: geo.width,
    shape: geo.shape,
    starColor: "#ffffff",
    backgroundColor: "#000000",
    useSpectralColors: false,
    renderMode: "skeleton",
  };
}
