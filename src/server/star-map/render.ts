/* eslint-disable @typescript-eslint/no-explicit-any */
import * as fs from "fs";
import * as path from "path";

import { JSDOM } from "jsdom";

import { fullSvgToSkeleton } from "./full-to-skeleton";

export interface RenderOptions {
  date: string;
  time: string;
  lat: number;
  lon: number;
  timezone: number;
  lang: string;
  showMilkyWay: boolean;
  showGrid: boolean;
  showPlanets: boolean;
  showStars: boolean;
  showStarNames: boolean;
  showPlanetNames: boolean;
  showDSOs: boolean;
  showDSONames: boolean;
  showConstellationLines: boolean;
  showConstellationNames: boolean;
  showConstellationBoundaries: boolean;
  showEquatorialLine: boolean;
  showGalacticPlane: boolean;
  showEclipticLine: boolean;
  showSupergalacticPlane: boolean;
  showSun: boolean;
  showMoon: boolean;
  backgroundColor: string;
  starColor: string;
  useSpectralColors: boolean;
  width: number;
  shape: "circle" | "rect";
  /** When `skeleton`, output is stripped of CSS theme; caller applies `mapTheme` (bake). */
  renderMode?: "full" | "skeleton";
}

/** Runtime location of the vendored D3 libs, compiled engine, and astronomy data. */
function assetsDir(): string {
  return (
    process.env.STAR_MAP_ASSETS_DIR ??
    path.join(process.cwd(), "star-map-assets")
  );
}

export async function generateStarMap(options: RenderOptions): Promise<string> {
  const ASSETS = assetsDir();

  const dom = new JSDOM(
    '<!DOCTYPE html><html><body><div id="celestial-map"></div></body></html>',
    {
      runScripts: "dangerously",
      resources: "usable",
      pretendToBeVisual: true,
    },
  );

  const { window } = dom;
  const { document } = window;
  const mapContainerSel = "#celestial-map";

  (window as any).parentElement = mapContainerSel;
  (window as any).$form = (id: string) =>
    document.querySelector(
      `${(window as any).parentElement} ~ #celestial-form #${id}`,
    );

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
  const d3Files = [
    "d3.js",
    "d3-queue.js",
    "d3.geo.projection.js",
    "d3.geo.zoom.js",
    "topojson.js",
  ];

  for (const file of d3Files) {
    const filePath = path.join(ASSETS, "lib", file);
    const content = fs.readFileSync(filePath, "utf8");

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

    if (modules[cleanName]) return modules[cleanName];

    const filePath = path.join(ASSETS, "engine", fileName);

    if (!fs.existsSync(filePath)) return {};

    let content = fs.readFileSync(filePath, "utf8");

    content = content.replace(
      /^(const|let|var)\s+Celestial\b/m,
      "var Celestial",
    );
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

    if (exported && typeof exported === "object") {
      for (const key in exported) {
        if (key === "__esModule") continue;

        if (key === "Celestial") {
          const celestialObj =
            typeof exported.Celestial === "function"
              ? exported.Celestial()
              : exported.Celestial;

          Object.assign((window as any).Celestial, celestialObj);
        } else {
          (window as any)[key] = exported[key];
        }
      }
    }

    if (cleanName === "celestial" && exported?.Celestial) {
      const inst =
        typeof exported.Celestial === "function"
          ? exported.Celestial()
          : exported.Celestial;

      Object.assign(inst, (window as any).Celestial);
      (window as any).Celestial = inst;
    }

    (window as any).module = oldModule;
    (window as any).exports = oldExports;

    return exported;
  };

  (window as any).require = (p: string) => {
    if (p.includes("d3")) return (window as any).d3;

    const modName = p
      .replace(/^\.\//, "")
      .replace(/\.js$/i, "")
      .split("/")
      .pop()!;

    if (modules[modName]) return modules[modName];

    return loadModule(modName);
  };

  // Load compiled engine modules in dependency order
  const engineFiles = [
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
  ];

  engineFiles.forEach((m) => loadModule(m));

  const Celestial = (window as any).Celestial;

  // Route d3.json to the filesystem (vendored star-map-assets/data/)
  d3.json = function (url: string, callback: (error: any, data: any) => void) {
    try {
      const fileName = path.basename(url);
      const filePath = path.join(ASSETS, "data", fileName);

      if (fs.existsSync(filePath)) {
        const data = JSON.parse(fs.readFileSync(filePath, "utf8"));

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

  return new Promise<string>((resolve, reject) => {
    try {
      const AZIMUTHAL_EQUAL_AREA_PROJ_SCALE = 340;

      const circleZoomToFill =
        1024 / (AZIMUTHAL_EQUAL_AREA_PROJ_SCALE * 2 * Math.SQRT2);

      const config = {
        width: options.width,
        projection:
          options.shape === "circle" ? "azimuthalEqualArea" : "equirectangular",
        transform:
          options.shape === "circle" ? "equatorial" : "equirectangular",
        geopos: [options.lat, options.lon],
        follow: "zenith",
        location: true,
        interactive: false,
        controls: false,
        form: false,
        lang: options.lang,
        datapath: "data/",
        ...(options.shape === "circle" ? { zoomlevel: circleZoomToFill } : {}),
        stars: {
          show: options.showStars,
          limit: 6,
          colors: options.useSpectralColors,
          style: { fill: options.starColor },
          designation: options.showStarNames,
          propername: options.showStarNames,
          propernameLimit: 2.5,
          designationLimit: 2.5,
          propernameType: options.lang === "ru" ? "ru" : "name",
        },
        dsos: {
          show: options.showDSOs,
          names: options.showDSONames,
          limit: 6,
          namesType: options.lang === "ru" ? "ru" : "name",
        },
        mw: { show: options.showMilkyWay },
        lines: {
          graticule: {
            show: options.showGrid,
            stroke: options.starColor,
            width: 0.6,
            opacity: 0.8,
          },
          equatorial: {
            show: options.showEquatorialLine,
            stroke: "#aaaaaa",
            width: 1.3,
            opacity: 0.7,
          },
          ecliptic: {
            show: options.showEclipticLine,
            stroke: "#66cc66",
            width: 1.3,
            opacity: 0.7,
          },
          galactic: {
            show: options.showGalacticPlane,
            stroke: "#cc6666",
            width: 1.3,
            opacity: 0.7,
          },
          supergalactic: {
            show: options.showSupergalacticPlane,
            stroke: "#cc66cc",
            width: 1.3,
            opacity: 0.7,
          },
        },
        planets: {
          show: options.showPlanets,
          which:
            options.showSun || options.showMoon
              ? [
                  "sol",
                  "mer",
                  "ven",
                  "ter",
                  "lun",
                  "mar",
                  "jup",
                  "sat",
                  "ura",
                  "nep",
                ]
              : [],
          names: options.showPlanetNames,
          namesType: options.lang === "ru" ? "ru" : "en",
        },
        constellations: {
          show:
            options.showConstellationLines ||
            options.showConstellationNames ||
            options.showConstellationBoundaries,
          names: options.showConstellationNames,
          namesType: options.lang === "ru" ? "ru" : "name",
          lines: options.showConstellationLines,
          bounds: options.showConstellationBoundaries,
        },
        background: {
          fill: options.backgroundColor,
          stroke: options.backgroundColor,
        },
        daylight: { show: false },
      };

      const [year, month, day] = options.date.split("-").map(Number);
      const [hour, min, sec] = options.time.split(":").map(Number);

      const date = new Date(
        Date.UTC(year!, month! - 1, day!, hour!, min!, sec!),
      );

      if (options.timezone !== 0) {
        date.setUTCHours(date.getUTCHours() - options.timezone);
      }

      if (typeof Celestial.display !== "function") {
        console.error(
          "Celestial.display is not a function. Celestial object keys:",
          Object.keys(Celestial),
        );
        reject(new Error("Celestial.display is not a function"));

        return;
      }

      Celestial.display(config);

      const cfg = (Celestial as any).settings().set(config);

      cfg.constellations.names = options.showConstellationNames;

      if (typeof Celestial.date === "function") Celestial.date(date);

      setTimeout(() => {
        Celestial.exportSVG((svgString: string) => {
          const finish = (raw: string) => {
            const mode = options.renderMode ?? "full";
            const out = mode === "skeleton" ? fullSvgToSkeleton(raw) : raw;

            resolve(out);
          };

          if (svgString && svgString.length > 500) finish(svgString);
          else {
            setTimeout(() => {
              Celestial.exportSVG((svgRetry: string) => {
                if (svgRetry && svgRetry.length > 500) finish(svgRetry);
                else
                  reject(new Error("SVG export failed or returned empty map"));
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
