export interface MapLayerStyle {
  /** Preferred for label / text layers */
  color?: string;
  fill?: string;
  fillOpacity?: number;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number | string;
  stroke?: string;
  strokeWidth?: number;
}

export interface MapTheme {
  layers: Record<string, MapLayerStyle>;
}

const DEFAULT_LABEL_FONT = "Inter, system-ui, sans-serif";
const DEFAULT_LABEL_SIZE = 11;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function normalizeLayerStyle(raw: unknown): MapLayerStyle {
  if (!isRecord(raw)) {
    return {};
  }

  const s: MapLayerStyle = {};

  if (typeof raw.fill === "string") {
    s.fill = raw.fill;
  }

  if (typeof raw.stroke === "string") {
    s.stroke = raw.stroke;
  }

  if (typeof raw.color === "string") {
    s.color = raw.color;
  }

  if (typeof raw.strokeWidth === "number" && Number.isFinite(raw.strokeWidth)) {
    s.strokeWidth = raw.strokeWidth;
  }

  if (typeof raw.fontFamily === "string") {
    s.fontFamily = raw.fontFamily;
  }

  if (typeof raw.fontSize === "number" && Number.isFinite(raw.fontSize)) {
    s.fontSize = raw.fontSize;
  }

  if (raw.fontWeight !== undefined) {
    s.fontWeight = raw.fontWeight as number | string;
  }

  if (typeof raw.fillOpacity === "number" && Number.isFinite(raw.fillOpacity)) {
    s.fillOpacity = raw.fillOpacity;
  }

  return s;
}

/**
 * Merges persisted `mapTheme` with legacy flat colors and sane defaults for bake.
 */
export function mergeStarMapThemeDefaults(config: Record<string, unknown>): MapTheme {
  const hex6 = /^#[0-9a-f]{6}$/i;
  const bgRaw = typeof config.backgroundColor === "string" ? config.backgroundColor : "#000000";

  const starRaw =
    typeof config.starColor === "string"
      ? config.starColor
      : typeof config.starsColor === "string"
        ? config.starsColor
        : "#FFFFFF";

  const backgroundColor = hex6.test(bgRaw) ? bgRaw : "#000000";
  const starColor = hex6.test(starRaw) ? starRaw : "#FFFFFF";
  const rawTheme = isRecord(config.mapTheme) ? config.mapTheme : {};
  const rawLayers = isRecord(rawTheme.layers) ? rawTheme.layers : {};
  const layers: Record<string, MapLayerStyle> = {};

  for (const [key, val] of Object.entries(rawLayers)) {
    layers[key] = normalizeLayerStyle(val);
  }

  const ensure = (id: string): MapLayerStyle => {
    let layer = layers[id];

    if (!layer) {
      layer = {};
      layers[id] = layer;
    }

    return layer;
  };

  const bg = ensure("background");

  // Flat `backgroundColor` is authoritative; persisted `layers.background.fill` must not override it.
  bg.fill = backgroundColor;

  const grid = ensure("grid");

  if (!grid.stroke) {
    grid.stroke = starColor;
  }

  grid.strokeWidth ??= 0.6;

  const stars = ensure("stars");

  stars.fill = starColor;

  const milky = ensure("milky-way");

  // User-editable, independent from starColor once set (mirrors `grid.stroke`); defaults to starColor.
  milky.fill ??= starColor;

  // User-editable opacity slider; defaults to 65%.
  milky.fillOpacity ??= 0.65;

  // Engine paints `milkyWayBg` with `cfg.background` (reversed polygon = sky outside MW band).
  const milkyBg = ensure("milky-way-bg");

  milkyBg.fill = bg.fill ?? backgroundColor;

  milkyBg.fillOpacity ??= bg.fillOpacity ?? 1;

  const constLines = ensure("const-lines");

  if (!constLines.stroke) {
    constLines.stroke = starColor;
  }

  constLines.strokeWidth ??= 0.8;

  const constBoundaries = ensure("const-boundaries");

  if (!constBoundaries.stroke) {
    constBoundaries.stroke = starColor;
  }

  constBoundaries.strokeWidth ??= 0.4;

  const planes = ["plane-equatorial", "plane-ecliptic", "plane-galactic", "plane-supergalactic"];

  for (const pid of planes) {
    const p = ensure(pid);

    if (!p.stroke) {
      p.stroke = starColor;
    }

    p.strokeWidth ??= 1.3;
  }

  const labelDefaults = (id: string) => {
    const L = ensure(id);

    if (!L.color && !L.fill) {
      L.color = starColor;
    }

    if (!L.fontFamily) {
      L.fontFamily = DEFAULT_LABEL_FONT;
    }

    L.fontSize ??= DEFAULT_LABEL_SIZE;

    L.fontWeight ??= 400;
  };

  labelDefaults("star-names");
  labelDefaults("star-designations");
  labelDefaults("const-names");
  labelDefaults("planet-names");
  labelDefaults("dso-names");
  labelDefaults("grid-values-lon");
  labelDefaults("grid-values-lat");

  const planets = ensure("planets");

  planets.fill = starColor;

  const dsos = ensure("dsos");

  dsos.fill = starColor;

  // Match sky fill: ignore stale persisted `layers["map-border"].stroke` (e.g. legacy #fff from starColor default).
  const mapBorder = ensure("map-border");

  mapBorder.stroke = bg.fill ?? backgroundColor;

  return { layers };
}
