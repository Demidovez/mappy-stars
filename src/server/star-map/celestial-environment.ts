/* eslint-disable @typescript-eslint/no-explicit-any */
import * as fs from "fs";
import * as path from "path";

import { JSDOM } from "jsdom";

import { assertEngineAssetsPresent, ENGINE_MODULE_FILES } from "./engine-assets";

import type { RenderOptions } from "./render-types";

/** Runtime location of the vendored D3 libs, compiled engine, and astronomy data. */
function resolveCelestial(exported: any): any {
  return typeof exported.Celestial === "function" ? exported.Celestial() : exported.Celestial;
}

function assignExportedKey(win: any, key: string, exported: any): void {
  if (key === "__esModule") {
    return;
  }

  if (key === "Celestial") {
    Object.assign(win.Celestial, resolveCelestial(exported));
  } else {
    win[key] = exported[key];
  }
}

/** Copies a freshly-evaluated engine module's exports onto the jsdom window. */
function wireLoadedModuleExports(win: any, cleanName: string, exported: any): void {
  if (exported && typeof exported === "object") {
    for (const key in exported) {
      assignExportedKey(win, key, exported);
    }
  }

  if (cleanName === "celestial" && exported?.Celestial) {
    const inst = resolveCelestial(exported);

    Object.assign(inst, win.Celestial);
    win.Celestial = inst;
  }
}

function assetsDir(): string {
  return process.env.STAR_MAP_ASSETS_DIR ?? path.join(process.cwd(), "star-map-assets");
}

/**
 * Caches raw file text (immutable vendored JS + astronomy JSON) across renders so we
 * don't re-read ~1.1 MB of engine/D3 source and up to 31 MB of catalogs from disk on
 * every request. NOTE: only the *text* is cached — JSON is re-parsed per render into a
 * fresh object because the Celestial engine mutates loaded features in place
 * (`getData` overwrites `geometry.coordinates` for non-equatorial transforms), so a
 * shared parsed object would corrupt subsequent maps.
 */
const fileTextCache = new Map<string, string>();

function readCachedText(filePath: string): string {
  const cached = fileTextCache.get(filePath);

  if (cached !== undefined) {
    return cached;
  }

  const content = fs.readFileSync(filePath, "utf8");

  fileTextCache.set(filePath, content);

  return content;
}

/**
 * Builds the jsdom window, loads the vendored D3 v3 stack and the compiled
 * Celestial engine modules into it, and routes `d3.json` to the local assets.
 * Returns the fully-wired `Celestial` instance ready for `display()`.
 */
export function createCelestialEnvironment(options: RenderOptions): { Celestial: any } {
  const ASSETS = assetsDir();

  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="celestial-map"></div></body></html>', {
    runScripts: "dangerously",
    resources: "usable",
    pretendToBeVisual: true,
  });

  const { window } = dom;
  const { document } = window;
  const mapContainerSel = "#celestial-map";

  (window as any).parentElement = mapContainerSel;
  (window as any).$form = (id: string) =>
    document.querySelector(`${(window as any).parentElement} ~ #celestial-form #${id}`);

  const noop = () => {};

  (window as any).enable = noop;
  (window as any).showAdvanced = noop;
  (window as any).testNumber = () => true;
  (window as any).fldEnable = noop;
  (window as any).setCenter = noop;
  (window as any).cfg = {};
  (window as any).starnames = {};
  (window as any).dsonames = {};
  (window as any).symbols = {};
  (window as any).τ = 2 * Math.PI;
  (window as any).halfπ = Math.PI / 2;
  (window as any).deg2rad = Math.PI / 180;

  // Load D3 v3 and extensions
  const d3Files = ["d3.js", "d3-queue.js", "d3.geo.projection.js", "d3.geo.zoom.js", "topojson.js"];

  for (const file of d3Files) {
    const filePath = path.join(ASSETS, "lib", file);
    const content = readCachedText(filePath);

    (window as any).eval(`
      (function() {
        var self = globalThis;
        var module = undefined;
        var define = undefined;
        ${content}
      })();
    `);
  }

  const d3 = (window as any).d3;

  if (!d3 || typeof d3.map !== "function") {
    throw new Error("Failed to load D3 v3 into JSDOM correctly");
  }

  const modules: Record<string, any> = {
    d3,
  };

  const CelestialBase: any = {
    version: "0.7.35",
    data: [],
    container: null,
    Canvas: {},
    settings() {
      return this;
    },
    set(c: any) {
      return c;
    },
    metrics: () => ({
      width: options.width,
      height: options.width / 2,
      margin: [0, 0],
      scale: 1,
    }),
    exportSVG: (cb: any) => cb(""),
    display: (_c: any) => {},
    redraw: () => {},
    reload: (_c: any) => {},
    reproject: (_c: any) => {},
    rotate: (_c: any) => {},
    zoomBy: (_f: any) => 1,
  };

  (window as any).Celestial = CelestialBase;

  const loadModule = (name: string) => {
    const fileName = name.endsWith(".js") ? name : name + ".js";
    const cleanName = fileName.replace("./", "").replace(".js", "");

    if (modules[cleanName]) {
      return modules[cleanName];
    }

    const filePath = path.join(ASSETS, "engine", fileName);

    if (!fs.existsSync(filePath)) {
      return {};
    }

    let content = readCachedText(filePath);

    content = content.replace(/^(const|let|var)\s+Celestial\b/m, "var Celestial");
    content = content.replace(/^(const|let|var)\s+d3\b/m, "var d3");

    const oldModule = (window as any).module;
    const oldExports = (window as any).exports;
    const newModule = { exports: {} };

    (window as any).module = newModule;
    (window as any).exports = newModule.exports;

    try {
      (window as any).eval(`
        (function(exports, module, require) {
          ${content}
        })((window.module.exports), (window.module), (window.require));
      `);
    } catch (e) {
      console.error(`Error evaluating ${fileName}:`, e);
    }

    const exported = newModule.exports as any;

    modules[cleanName] = exported;

    wireLoadedModuleExports(window, cleanName, exported);

    (window as any).module = oldModule;
    (window as any).exports = oldExports;

    return exported;
  };

  (window as any).require = (p: string) => {
    if (p.includes("d3")) {
      return (window as any).d3;
    }

    const modName = p.replace(/^\.\//, "").replace(/\.js$/i, "").split("/").pop()!;

    if (modules[modName]) {
      return modules[modName];
    }

    return loadModule(modName);
  };

  // Fail loudly if the vendored engine wasn't deployed, instead of silently rendering a
  // blank poster (loadModule returns {} for a missing file).
  assertEngineAssetsPresent(ASSETS);

  // Load compiled engine modules in dependency order.
  ENGINE_MODULE_FILES.forEach((m) => loadModule(m));

  const Celestial = (window as any).Celestial;

  // Route d3.json to the filesystem (vendored star-map-assets/data/)
  d3.json = function (url: string, callback: (error: any, data: any) => void) {
    try {
      const fileName = path.basename(url);
      const filePath = path.join(ASSETS, "data", fileName);

      if (fs.existsSync(filePath)) {
        // Parse fresh each call: the engine mutates loaded features in place, so the
        // cached text (not a shared parsed object) is what's reused across renders.
        const data = JSON.parse(readCachedText(filePath));

        callback(null, data);
      } else {
        console.warn(`Star-map data file not found: ${filePath}`);
        callback(new Error(`File not found: ${url}`), null);
      }
    } catch (err) {
      console.error(`Error loading JSON ${url}:`, err);
      callback(err, null);
    }
  };

  return { Celestial };
}
