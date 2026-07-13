/**
 * Single source of truth for star-map defaults and shape coercion, shared by the client
 * (new-element creation + config normalization) and the server (element defaults + config
 * normalization). Keeping one copy prevents guest (client-created) and server-created
 * projects from rendering differently and stops preview-cache-key drift (M3).
 *
 * Only NON-contextual values live here. `date` (today), `starColor`/`backgroundColor`/
 * `mapTheme` (derived from the poster background), and the element's on-canvas `width`
 * are set by each caller; `width` below is just the normalization fallback.
 */
export const STAR_MAP_DEFAULTS = {
  time: "21:00:00",
  lat: 55.7558,
  lon: 37.6173,
  coordinateInputFormat: "decimal",
  lang: "en",
  timezone: 3,
  width: 600,
  shape: "circle",
  useSpectralColors: false,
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
  showDSOs: true,
  showDSONames: true,
  showConstellationLines: true,
  showConstellationNames: true,
  showConstellationBoundaries: false,
} as const;

export type StarMapShape = "circle" | "rect";

/** Canonical shape coercion — legacy `"square"` maps to `"rect"`; anything else to `"circle"`. */
export function coerceStarMapShape(value: unknown): StarMapShape {
  return value === "rect" || value === "square" ? "rect" : "circle";
}
