import {
  DOMParser,
  XMLSerializer,
  type Document as XmldomDocument,
  type Element as XmldomElement,
} from "@xmldom/xmldom";

import { mergeStarMapThemeDefaults } from "@/server/modules/map-theme/merge-defaults";

import type { MapLayerStyle } from "@/server/modules/map-theme/merge-defaults";

const SVG_NS = "http://www.w3.org/2000/svg";

const LABEL_KIND_TO_LAYER: Record<string, string> = {
  "star-name": "star-names",
  "star-designation": "star-designations",
  "constellation-name": "const-names",
  "planet-name": "planet-names",
  "dso-name": "dso-names",
  "grid-label-lon": "grid-values-lon",
  "grid-label-lat": "grid-values-lat",
};

function walkElements(
  node: XmldomElement,
  visit: (el: XmldomElement) => void,
): void {
  visit(node);

  const children = node.childNodes;

  for (let i = 0; i < children.length; i++) {
    const c = children[i];

    if (c?.nodeType === 1) {
      walkElements(c as XmldomElement, visit);
    }
  }
}

function paintStrokeShapes(
  group: XmldomElement | null,
  style: MapLayerStyle,
): void {
  if (!group) {
    return;
  }

  const stroke = style.stroke ?? "#ffffff";
  const width = style.strokeWidth ?? 1;

  walkElements(group, (el) => {
    const tag = el.tagName;

    if (
      tag === "path" ||
      tag === "line" ||
      tag === "polyline" ||
      tag === "polygon" ||
      tag === "circle" ||
      tag === "ellipse"
    ) {
      el.setAttribute("stroke", stroke);
      el.setAttribute("stroke-width", String(width));
      el.setAttribute("fill", "none");
    }
  });
}

function paintFillShapes(
  group: XmldomElement | null,
  style: MapLayerStyle,
): void {
  if (!group) {
    return;
  }

  const fill = style.fill ?? "#ffffff";

  walkElements(group, (el) => {
    const tag = el.tagName;

    if (
      tag === "path" ||
      tag === "polygon" ||
      tag === "circle" ||
      tag === "ellipse"
    ) {
      el.setAttribute("fill", fill);

      if (style.fillOpacity !== undefined) {
        el.setAttribute("fill-opacity", String(style.fillOpacity));
      }

      el.setAttribute("stroke", "none");
    }
  });
}

function bakeLabels(
  doc: XmldomDocument,
  layers: Record<string, MapLayerStyle>,
): void {
  const roots = doc.getElementsByTagName("g");
  const toProcess: XmldomElement[] = [];

  for (let i = 0; i < roots.length; i++) {
    const g = roots[i];

    if (
      g.getAttribute("data-label-kind") &&
      g.getAttribute("data-text") !== null
    ) {
      toProcess.push(g);
    }
  }

  for (const g of toProcess) {
    const kind = g.getAttribute("data-label-kind") ?? "";
    const layerId = LABEL_KIND_TO_LAYER[kind] ?? "star-names";
    const st = layers[layerId] ?? {};
    const fill = st.color ?? st.fill ?? "#ffffff";
    const fontFamily = st.fontFamily ?? "sans-serif";
    const fontSize = st.fontSize ?? 11;
    const fontWeight = st.fontWeight ?? 400;
    const text = doc.createElementNS(SVG_NS, "text");

    text.setAttribute("fill", fill);
    text.setAttribute("font-family", fontFamily);
    text.setAttribute("font-size", String(fontSize));
    text.setAttribute("font-weight", String(fontWeight));
    text.setAttribute("x", "0");
    text.setAttribute("y", "0");

    const dy = g.getAttribute("data-dy");

    if (dy) {
      text.setAttribute("dy", dy);
    }

    const dx = g.getAttribute("data-dx");

    if (dx) {
      text.setAttribute("dx", dx);
    }

    const t = g.getAttribute("data-text") ?? "";

    text.appendChild(doc.createTextNode(t));
    g.appendChild(text);
  }
}

function cfgBool(
  config: Record<string, unknown>,
  key: string,
  defaultValue: boolean,
): boolean {
  const value = config[key];

  return typeof value === "boolean" ? value : defaultValue;
}

/**
 * Shows/hides layer groups from user toggles. Skeleton from the renderer contains all layers; visibility is cosmetic only.
 */
export function applyStarMapLayerVisibility(
  doc: XmldomDocument,
  config: Record<string, unknown>,
): void {
  const vis = (id: string, show: boolean) => {
    const el = doc.getElementById(id);

    if (!el) {
      return;
    }

    if (show) {
      el.removeAttribute("visibility");
    } else {
      el.setAttribute("visibility", "hidden");
    }
  };

  const showGrid = cfgBool(config, "showGrid", true);

  vis("grid", showGrid);
  vis("grid-values-lon", showGrid);
  vis("grid-values-lat", showGrid);

  vis("stars", cfgBool(config, "showStars", true));
  vis("star-names", cfgBool(config, "showStarNames", true));
  vis("star-designations", cfgBool(config, "showStarNames", true));

  vis("milky-way", cfgBool(config, "showMilkyWay", true));
  vis("milky-way-bg", cfgBool(config, "showMilkyWay", true));

  vis("const-lines", cfgBool(config, "showConstellationLines", true));
  vis("const-names", cfgBool(config, "showConstellationNames", true));
  vis(
    "const-boundaries",
    cfgBool(config, "showConstellationBoundaries", false),
  );

  vis("dsos", cfgBool(config, "showDSOs", true));
  vis("dso-names", cfgBool(config, "showDSONames", true));

  vis("planets", cfgBool(config, "showPlanets", true));
  vis("planet-names", cfgBool(config, "showPlanetNames", true));

  vis("plane-equatorial", cfgBool(config, "showEquatorialLine", false));
  vis("plane-galactic", cfgBool(config, "showGalacticPlane", false));
  vis("plane-ecliptic", cfgBool(config, "showEclipticLine", false));
  vis("plane-supergalactic", cfgBool(config, "showSupergalacticPlane", false));
}

/**
 * Applies `mapTheme` from config to a skeleton SVG (`renderMode: skeleton`).
 */
export function bakeStarMapSkeleton(
  svgMarkup: string,
  config: Record<string, unknown>,
): string {
  const theme = mergeStarMapThemeDefaults(config);
  const { layers } = theme;
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgMarkup, "image/svg+xml");
  const root = doc.documentElement;

  if (root?.nodeName.toLowerCase() !== "svg") {
    return svgMarkup;
  }

  walkElements(root, (el) => {
    const role = el.getAttribute("data-role");

    if (role === "background") {
      const fill = layers.background?.fill ?? "#000000";

      el.setAttribute("fill", fill);
      el.removeAttribute("stroke");
    }

    if (role === "grid-line") {
      const stroke = layers.grid?.stroke ?? "#ffffff";
      const w = layers.grid?.strokeWidth ?? 0.6;

      el.setAttribute("stroke", stroke);
      el.setAttribute("stroke-width", String(w));
      el.setAttribute("fill", "none");
    }

    if (role === "star-point") {
      const fill = layers.stars?.fill ?? "#ffffff";

      el.setAttribute("fill", fill);
      el.removeAttribute("stroke");
    }
  });

  paintFillShapes(
    doc.getElementById("milky-way"),
    layers["milky-way"] ?? { fill: "#ffffff" },
  );
  paintFillShapes(
    doc.getElementById("milky-way-bg"),
    layers["milky-way-bg"] ?? layers.background ?? { fill: "#000000" },
  );

  paintStrokeShapes(
    doc.getElementById("const-lines"),
    layers["const-lines"] ?? {},
  );
  paintStrokeShapes(
    doc.getElementById("const-boundaries"),
    layers["const-boundaries"] ?? {},
  );

  paintStrokeShapes(
    doc.getElementById("plane-equatorial"),
    layers["plane-equatorial"] ?? {},
  );
  paintStrokeShapes(
    doc.getElementById("plane-ecliptic"),
    layers["plane-ecliptic"] ?? {},
  );
  paintStrokeShapes(
    doc.getElementById("plane-galactic"),
    layers["plane-galactic"] ?? {},
  );
  paintStrokeShapes(
    doc.getElementById("plane-supergalactic"),
    layers["plane-supergalactic"] ?? {},
  );

  paintFillShapes(doc.getElementById("dsos"), layers.dsos ?? {});
  paintFillShapes(doc.getElementById("planets"), layers.planets ?? {});

  paintStrokeShapes(
    doc.getElementById("map-border"),
    layers["map-border"] ?? {},
  );

  bakeLabels(doc, layers);

  applyStarMapLayerVisibility(doc, config);

  return new XMLSerializer().serializeToString(doc);
}
