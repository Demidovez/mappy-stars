/**
 * Skeleton SVG contract: stable layer ids and label kinds for backend bake + frontend.
 * Engine group ids are normalized to these short ids (see full-to-skeleton.ts).
 */

export const SKELETON_LAYER_IDS = {
  background: "background",
  grid: "grid",
  stars: "stars",
  starNames: "star-names",
  starDesignations: "star-designations",
  milkyWay: "milky-way",
  milkyWayBg: "milky-way-bg",
  constLines: "const-lines",
  constNames: "const-names",
  constBoundaries: "const-boundaries",
  planets: "planets",
  dsos: "dsos",
  planetNames: "planet-names",
  dsoNames: "dso-names",
  gridvaluesLon: "grid-values-lon",
  gridvaluesLat: "grid-values-lat",
  mapBorder: "map-border",
} as const;

export type SkeletonLayerId =
  (typeof SKELETON_LAYER_IDS)[keyof typeof SKELETON_LAYER_IDS];

export const LABEL_KINDS = {
  starName: "star-name",
  starDesignation: "star-designation",
  constellationName: "constellation-name",
  planetName: "planet-name",
  dsoName: "dso-name",
  gridLon: "grid-label-lon",
  gridLat: "grid-label-lat",
} as const;

export type LabelKind = (typeof LABEL_KINDS)[keyof typeof LABEL_KINDS];

export const DATA_ROLES = {
  background: "background",
  starPoint: "star-point",
  gridLine: "grid-line",
} as const;
