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

/** Maps poster anchor to CSS `object-position` (pairs with `object-fit`). */
export function posterBackgroundCssObjectPosition(
  position: PosterBackgroundObjectPosition,
): string {
  switch (position) {
    case "top":
      return "center top";
    case "bottom":
      return "center bottom";
    case "left":
      return "left center";
    case "right":
      return "right center";
    case "topLeft":
      return "left top";
    case "topRight":
      return "right top";
    case "bottomLeft":
      return "left bottom";
    case "bottomRight":
      return "right bottom";
    case "center":
    default:
      return "center center";
  }
}

export function defaultPosterBackgroundFields(): {
  posterBackgroundUserImageId: string | null;
  posterBackgroundObjectFit: PosterBackgroundObjectFit;
  posterBackgroundObjectPosition: PosterBackgroundObjectPosition;
  posterBackgroundImageVisible: boolean;
} {
  return {
    posterBackgroundUserImageId: null,
    posterBackgroundObjectFit: "cover",
    posterBackgroundObjectPosition: "center",
    posterBackgroundImageVisible: true,
  };
}

/** Defaults for image-layer raster options (aligned with poster background image). */
export function defaultImageRasterConfig(): {
  objectFit: PosterBackgroundObjectFit;
  objectPosition: PosterBackgroundObjectPosition;
} {
  return {
    objectFit: "cover",
    objectPosition: "center",
  };
}
