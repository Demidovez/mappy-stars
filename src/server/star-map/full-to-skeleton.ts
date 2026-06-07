import { JSDOM } from "jsdom";

import { DATA_ROLES, LABEL_KINDS } from "./contract";

const SVG_NS = "http://www.w3.org/2000/svg";

/** Engine exportSVG group id -> skeleton `<g id>` */
const GROUP_ID_MAP: Record<string, string> = {
  background: "background",
  milkyWay: "milky-way",
  milkyWayBg: "milky-way-bg",
  gridLines: "grid",
  constBoundaries: "const-boundaries",
  planesequatorial: "plane-equatorial",
  planesecliptic: "plane-ecliptic",
  planesgalactic: "plane-galactic",
  planessupergalactic: "plane-supergalactic",
  constLines: "const-lines",
  mapBorder: "map-border",
  stars: "stars",
  dsos: "dsos",
  planets: "planets",
  gridvaluesLon: "grid-values-lon",
  gridvaluesLat: "grid-values-lat",
  constNames: "const-names",
  starDesignations: "star-designations",
  starNames: "star-names",
  dsoNames: "dso-names",
  planetNames: "planet-names",
  horizon: "horizon",
  daylight: "daylight",
};

function renameGroupIds(doc: Document): void {
  for (const [from, to] of Object.entries(GROUP_ID_MAP)) {
    const el = doc.getElementById(from);

    if (el) {
      el.setAttribute("id", to);
    }
  }
}

function removeEmbeddedStyles(svg: Element): void {
  const styleNodes = svg.querySelectorAll("defs style, style");

  styleNodes.forEach((n) => n.parentNode?.removeChild(n));
}

function approxRadiusFromPath(d: string | null): string {
  if (!d) {
    return "1";
  }

  const arc = d.match(/a\s+([\d.]+)\s*,\s*([\d.]+)/i);

  if (arc) {
    return String(Math.max(parseFloat(arc[1]!), parseFloat(arc[2]!)));
  }

  const nums = d.match(/[\d.]+/g);

  if (nums?.length) {
    const v = parseFloat(nums[nums.length - 1]!);

    return Number.isFinite(v) ? String(v) : "1";
  }

  return "1";
}

function spectralTenthsFromStarClass(className: string | null): string | null {
  if (!className || !className.startsWith("stars")) {
    return null;
  }

  const rest = className.slice("stars".length).trim();

  if (!rest) {
    return null;
  }

  const n = parseInt(rest, 10);

  return Number.isFinite(n) ? String(n) : null;
}

function stripStarPaths(group: Element | null): void {
  if (!group) {
    return;
  }

  const paths = group.querySelectorAll("path");

  paths.forEach((path) => {
    const d = path.getAttribute("d");
    const cls = path.getAttribute("class");
    const tenths = spectralTenthsFromStarClass(cls);

    if (tenths !== null) {
      path.setAttribute("data-spectral-tenths", tenths);
    }

    path.setAttribute("data-size", approxRadiusFromPath(d));
    path.setAttribute("data-role", DATA_ROLES.starPoint);
    path.removeAttribute("class");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "none");
  });
}

function stripGridPaths(doc: Document): void {
  const group = doc.getElementById("grid");

  if (!group) {
    return;
  }

  const paths = group.querySelectorAll("path,line,polyline");

  paths.forEach((node) => {
    node.setAttribute("data-role", DATA_ROLES.gridLine);
    node.setAttribute("fill", "none");
    node.setAttribute("stroke", "none");
    node.removeAttribute("class");
  });
}

function stripPlanePaths(doc: Document): void {
  const ids = [
    "plane-equatorial",
    "plane-ecliptic",
    "plane-galactic",
    "plane-supergalactic",
  ];

  for (const id of ids) {
    const group = doc.getElementById(id);

    if (!group) {
      continue;
    }

    const paths = group.querySelectorAll("path,line,polyline");

    paths.forEach((node) => {
      node.setAttribute("fill", "none");
      node.setAttribute("stroke", "none");
      node.removeAttribute("class");
    });
  }
}

function stripGenericPathsForLayers(doc: Document, layerIds: string[]): void {
  for (const id of layerIds) {
    const group = doc.getElementById(id);

    if (!group) {
      continue;
    }

    const paths = group.querySelectorAll("path,line,polyline,polygon");

    paths.forEach((node) => {
      node.removeAttribute("class");
      node.setAttribute("fill", "none");
      node.setAttribute("stroke", "none");
    });
  }
}

function textToLabelPlaceholders(
  doc: Document,
  groupId: string,
  labelKind: string,
): void {
  const group = doc.getElementById(groupId);

  if (!group) {
    return;
  }

  const texts = Array.from(group.querySelectorAll("text"));

  for (const text of texts) {
    const content = (text.textContent ?? "").trim();
    const transform = text.getAttribute("transform") ?? "";
    const dy = text.getAttribute("dy") ?? "";
    const dx = text.getAttribute("dx") ?? "";
    const g = doc.createElementNS(SVG_NS, "g");

    g.setAttribute("data-label-kind", labelKind);

    if (content) {
      g.setAttribute("data-text", content);
    }

    if (transform) {
      g.setAttribute("transform", transform);
    }

    if (dy) {
      g.setAttribute("data-dy", dy);
    }

    if (dx) {
      g.setAttribute("data-dx", dx);
    }

    text.parentNode?.insertBefore(g, text);
    text.remove();
  }
}

function markBackground(doc: Document): void {
  const bg = doc.getElementById("background");

  if (!bg) {
    return;
  }

  const rect = bg.querySelector("rect,circle,path");

  if (rect) {
    rect.setAttribute("data-role", DATA_ROLES.background);
    rect.setAttribute("fill", "none");
    rect.setAttribute("stroke", "none");
  }
}

/**
 * Converts a fully styled Celestial SVG string into a skeleton: no CSS theme in-file,
 * stable ids, `data-size` / `data-text` / `data-label-kind` for backend bake.
 */
export function fullSvgToSkeleton(svgMarkup: string): string {
  const dom = new JSDOM(svgMarkup, { contentType: "image/svg+xml" });
  const doc = dom.window.document;
  const svg = doc.querySelector("svg");

  if (!svg) {
    return svgMarkup;
  }

  removeEmbeddedStyles(svg);
  renameGroupIds(doc);
  markBackground(doc);
  stripGridPaths(doc);
  stripPlanePaths(doc);
  stripStarPaths(doc.getElementById("stars"));
  stripGenericPathsForLayers(doc, [
    "milky-way",
    "milky-way-bg",
    "const-lines",
    "const-boundaries",
    "dsos",
    "planets",
    "map-border",
    "horizon",
    "daylight",
  ]);

  textToLabelPlaceholders(doc, "star-names", LABEL_KINDS.starName);
  textToLabelPlaceholders(
    doc,
    "star-designations",
    LABEL_KINDS.starDesignation,
  );
  textToLabelPlaceholders(doc, "const-names", LABEL_KINDS.constellationName);
  textToLabelPlaceholders(doc, "planet-names", LABEL_KINDS.planetName);
  textToLabelPlaceholders(doc, "dso-names", LABEL_KINDS.dsoName);
  textToLabelPlaceholders(doc, "grid-values-lon", LABEL_KINDS.gridLon);
  textToLabelPlaceholders(doc, "grid-values-lat", LABEL_KINDS.gridLat);

  svg.setAttribute("data-render-mode", "skeleton");

  return svg.outerHTML;
}
