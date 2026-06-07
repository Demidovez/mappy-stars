export const POSTER_BACKGROUND_OBJECT_FITS = [
  "cover",
  "contain",
  "fill",
] as const;
export type PosterBackgroundObjectFit =
  (typeof POSTER_BACKGROUND_OBJECT_FITS)[number];

export const POSTER_BACKGROUND_OBJECT_POSITIONS = [
  "center",
  "top",
  "bottom",
  "left",
  "right",
  "topLeft",
  "topRight",
  "bottomLeft",
  "bottomRight",
] as const;
export type PosterBackgroundObjectPosition =
  (typeof POSTER_BACKGROUND_OBJECT_POSITIONS)[number];

const POSITION_TO_SVG_ALIGN: Record<PosterBackgroundObjectPosition, string> = {
  center: "xMidYMid",
  top: "xMidYMin",
  bottom: "xMidYMax",
  left: "xMinYMid",
  right: "xMaxYMid",
  topLeft: "xMinYMin",
  topRight: "xMaxYMin",
  bottomLeft: "xMinYMax",
  bottomRight: "xMaxYMax",
};

export function posterBackgroundSvgPreserveAspectRatio(
  fit: PosterBackgroundObjectFit,
  position: PosterBackgroundObjectPosition,
): string {
  if (fit === "fill") {
    return "none";
  }

  const align = POSITION_TO_SVG_ALIGN[position] ?? "xMidYMid";
  const meetOrSlice = fit === "contain" ? "meet" : "slice";

  return `${align} ${meetOrSlice}`;
}

export function normalizePosterBackgroundUserImageId(
  value: unknown,
): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  if (trimmed === "") {
    return null;
  }

  const uuidOk =
    /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(
      trimmed,
    ) && trimmed.length === 36;

  return uuidOk ? trimmed : null;
}

export function normalizePosterBackgroundObjectFit(
  value: unknown,
): PosterBackgroundObjectFit {
  if (value === "contain" || value === "fill") {
    return value;
  }

  return "cover";
}

export function normalizePosterBackgroundObjectPosition(
  value: unknown,
): PosterBackgroundObjectPosition {
  if (
    typeof value === "string" &&
    (POSTER_BACKGROUND_OBJECT_POSITIONS as readonly string[]).includes(value)
  ) {
    return value as PosterBackgroundObjectPosition;
  }

  return "center";
}

/** Default true: show library image on canvas and exports when an id is set. */
export function normalizePosterBackgroundImageVisible(value: unknown): boolean {
  return value !== false;
}
