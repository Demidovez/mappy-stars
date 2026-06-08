import { buildCelestialConfig, parseRenderDate } from "./celestial-config";
import { createCelestialEnvironment } from "./celestial-environment";
import { fullSvgToSkeleton } from "./full-to-skeleton";

import type { RenderOptions } from "./render-types";

export type { RenderOptions } from "./render-types";

export async function generateStarMap(options: RenderOptions): Promise<string> {
  const { Celestial } = createCelestialEnvironment(options);

  return new Promise<string>((resolve, reject) => {
    try {
      const config = buildCelestialConfig(options);
      const date = parseRenderDate(options);

      if (typeof Celestial.display !== "function") {
        console.error("Celestial.display is not a function. Celestial object keys:", Object.keys(Celestial));
        reject(new Error("Celestial.display is not a function"));

        return;
      }

      Celestial.display(config);

      const cfg = Celestial.settings().set(config);

      cfg.constellations.names = options.showConstellationNames;

      if (typeof Celestial.date === "function") {
        Celestial.date(date);
      }

      setTimeout(() => {
        Celestial.exportSVG((svgString: string) => {
          const finish = (raw: string) => {
            const mode = options.renderMode ?? "full";
            const out = mode === "skeleton" ? fullSvgToSkeleton(raw) : raw;

            resolve(out);
          };

          if (svgString && svgString.length > 500) {
            finish(svgString);
          } else {
            setTimeout(() => {
              Celestial.exportSVG((svgRetry: string) => {
                if (svgRetry && svgRetry.length > 500) {
                  finish(svgRetry);
                } else {
                  reject(new Error("SVG export failed or returned empty map"));
                }
              });
            }, 2000);
          }
        });
      }, 2000);
    } catch (err) {
      reject(err);
    }
  });
}
