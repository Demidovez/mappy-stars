import { z } from "zod";

import { generateStarMap } from "./render";

/** Mirrors the old star-map-service POST /render/svg body schema (applies defaults). */
const renderRequestSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z
    .string()
    .regex(/^\d{2}:\d{2}:\d{2}$/)
    .default("00:00:00"),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  timezone: z.number().min(-12).max(14).default(0),
  lang: z.string().default("en"),
  showMilkyWay: z.boolean().default(true),
  showGrid: z.boolean().default(true),
  showPlanets: z.boolean().default(true),
  showStars: z.boolean().default(true),
  showStarNames: z.boolean().default(false),
  showPlanetNames: z.boolean().default(false),
  showDSOs: z.boolean().default(false),
  showDSONames: z.boolean().default(false),
  showConstellationLines: z.boolean().default(true),
  showConstellationNames: z.boolean().default(true),
  showConstellationBoundaries: z.boolean().default(false),
  showEquatorialLine: z.boolean().default(false),
  showGalacticPlane: z.boolean().default(false),
  showEclipticLine: z.boolean().default(false),
  showSupergalacticPlane: z.boolean().default(false),
  showSun: z.boolean().default(true),
  showMoon: z.boolean().default(true),
  backgroundColor: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .default("#000000"),
  starColor: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .default("#ffffff"),
  useSpectralColors: z.boolean().default(false),
  width: z.number().min(100).max(2000).default(1000),
  shape: z.enum(["circle", "rect"]).default("circle"),
  renderMode: z.enum(["full", "skeleton"]).default("full"),
});

/**
 * In-process replacement for the former HTTP call to star-map-service
 * `POST /render/svg`. Builds the skeleton SVG (the caller bakes the theme).
 */
export async function renderStarMapSkeleton(
  payload: Record<string, unknown>,
): Promise<string> {
  const options = renderRequestSchema.parse(payload);

  return generateStarMap(options);
}
