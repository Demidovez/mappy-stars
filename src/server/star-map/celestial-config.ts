import type { RenderOptions } from "./render-types";

const AZIMUTHAL_EQUAL_AREA_PROJ_SCALE = 340;
const circleZoomToFill = 1024 / (AZIMUTHAL_EQUAL_AREA_PROJ_SCALE * 2 * Math.SQRT2);

/** Builds the d3-celestial config object from the validated render options. */
export function buildCelestialConfig(options: RenderOptions) {
  return {
    width: options.width,
    projection: options.shape === "circle" ? "azimuthalEqualArea" : "equirectangular",
    transform: options.shape === "circle" ? "equatorial" : "equirectangular",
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
          ? ["sol", "mer", "ven", "ter", "lun", "mar", "jup", "sat", "ura", "nep"]
          : [],
      names: options.showPlanetNames,
      namesType: options.lang === "ru" ? "ru" : "en",
    },
    constellations: {
      show: options.showConstellationLines || options.showConstellationNames || options.showConstellationBoundaries,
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
}

/** Parses the render date/time, applying the timezone offset to get a UTC instant. */
export function parseRenderDate(options: RenderOptions): Date {
  const [year = 0, month = 1, day = 1] = options.date.split("-").map(Number);
  const [hour = 0, min = 0, sec = 0] = options.time.split(":").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, hour, min, sec));

  if (options.timezone !== 0) {
    date.setUTCHours(date.getUTCHours() - options.timezone);
  }

  return date;
}
