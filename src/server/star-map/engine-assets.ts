import fs from "node:fs";
import path from "node:path";

/**
 * Vendored Celestial engine modules loaded (in dependency order) to render star maps.
 * Kept here as the single source of truth so the loader and a smoke test agree on the set.
 */
export const ENGINE_MODULE_FILES = [
  "util",
  "config",
  "celestial",
  "projection",
  "transform",
  "horizontal",
  "add",
  "get",
  "canvas",
  "form",
  "location",
  "kepler",
  "moon",
  "svg",
  "datetimepicker",
] as const;

/**
 * Fails loudly if a core engine module is missing under `<assetsDir>/engine`. The loader
 * otherwise silently returns `{}` for a missing file, which renders a blank/broken poster
 * with no signal — a bad deploy (assets not copied) should surface as an export error, not
 * a corrupt artifact (M8/LOW).
 */
export function assertEngineAssetsPresent(assetsDir: string): void {
  const missing = ENGINE_MODULE_FILES.filter((name) => !fs.existsSync(path.join(assetsDir, "engine", `${name}.js`)));

  if (missing.length > 0) {
    throw new Error(
      `Star-map engine assets missing under ${assetsDir}/engine: ${missing.join(", ")}. ` +
        "The vendored Celestial engine did not deploy correctly.",
    );
  }
}
