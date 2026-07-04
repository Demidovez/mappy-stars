import { buildCelestialConfig, parseRenderDate } from "./celestial-config";
import { createCelestialEnvironment } from "./celestial-environment";
import { fullSvgToSkeleton } from "./full-to-skeleton";

import type { RenderOptions } from "./render-types";

export type { RenderOptions } from "./render-types";

/** A produced SVG shorter than this is treated as "not ready yet" (empty/partial). */
const MIN_VALID_SVG_LENGTH = 500;
const SVG_POLL_INTERVAL_MS = 60;
const SVG_EXPORT_TIMEOUT_MS = 5000;

/**
 * Polls `exportSVG` until the map is ready, instead of blindly waiting a fixed 2s
 * (+2s retry). "Ready" = a non-trivial SVG whose length is stable across two
 * consecutive polls, so we don't resolve on a still-being-drawn (growing) map if the
 * engine draws asynchronously. With synchronous data loading this settles within a
 * tick or two — turning a hard ~2s floor into tens of milliseconds — while still
 * allowing up to the timeout for slower renders (and accepting the last good SVG at
 * the deadline rather than failing).
 */
export function exportSvgWhenReady(Celestial: { exportSVG: (cb: (svg: string) => void) => void }): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const deadline = Date.now() + SVG_EXPORT_TIMEOUT_MS;

    let settled = false;
    let lastLength = -1;

    const finish = (svg: null | string) => {
      settled = true;
      clearTimeout(guard);

      if (svg && svg.length > MIN_VALID_SVG_LENGTH) {
        resolve(svg);
      } else {
        reject(new Error("SVG export failed or returned empty map"));
      }
    };

    const guard = setTimeout(() => {
      if (!settled) {
        finish(null);
      }
    }, SVG_EXPORT_TIMEOUT_MS + SVG_POLL_INTERVAL_MS);

    const attempt = () => {
      if (settled) {
        return;
      }

      Celestial.exportSVG((svg: string) => {
        if (settled) {
          return;
        }

        const length = svg ? svg.length : 0;

        // Stable, non-trivial SVG across two polls → drawing has finished.
        if (length > MIN_VALID_SVG_LENGTH && length === lastLength) {
          finish(svg);

          return;
        }

        if (Date.now() >= deadline) {
          // Out of time: accept the last good SVG if we have one, else fail.
          finish(length > MIN_VALID_SVG_LENGTH ? svg : null);

          return;
        }

        lastLength = length;
        setTimeout(attempt, SVG_POLL_INTERVAL_MS);
      });
    };

    attempt();
  });
}

export async function generateStarMap(options: RenderOptions): Promise<string> {
  const { Celestial } = createCelestialEnvironment(options);
  const config = buildCelestialConfig(options);
  const date = parseRenderDate(options);

  if (typeof Celestial.display !== "function") {
    console.error("Celestial.display is not a function. Celestial object keys:", Object.keys(Celestial));
    throw new Error("Celestial.display is not a function");
  }

  Celestial.display(config);

  const cfg = Celestial.settings().set(config);

  cfg.constellations.names = options.showConstellationNames;

  if (typeof Celestial.date === "function") {
    Celestial.date(date);
  }

  const raw = await exportSvgWhenReady(Celestial);
  const mode = options.renderMode ?? "full";

  return mode === "skeleton" ? fullSvgToSkeleton(raw) : raw;
}
