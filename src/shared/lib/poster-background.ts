export const POSTER_BACKGROUND_OBJECT_FITS = ["cover", "contain", "fill"] as const;
export type PosterBackgroundObjectFit = (typeof POSTER_BACKGROUND_OBJECT_FITS)[number];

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
export type PosterBackgroundObjectPosition = (typeof POSTER_BACKGROUND_OBJECT_POSITIONS)[number];

/** 3×3 grid order for object-position pickers (row-major, top-to-bottom). */
export const POSTER_BACKGROUND_OBJECT_POSITION_GRID: ReadonlyArray<readonly PosterBackgroundObjectPosition[]> = [
  ["topLeft", "top", "topRight"],
  ["left", "center", "right"],
  ["bottomLeft", "bottom", "bottomRight"],
] as const;

/** Maps poster anchor to CSS `object-position` (pairs with `object-fit`). */
export function posterBackgroundCssObjectPosition(position: PosterBackgroundObjectPosition): string {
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

export function defaultPosterBackground(): {
  color: string;
  imageId: null;
  imageVisible: boolean;
  objectFit: PosterBackgroundObjectFit;
  objectPosition: PosterBackgroundObjectPosition;
} {
  return {
    color: "#0f172a",
    imageId: null,
    objectFit: "cover",
    objectPosition: "center",
    imageVisible: true,
  };
}

/** @deprecated Use defaultPosterBackground */
export function defaultPosterBackgroundFields(): {
  posterBackgroundImageVisible: boolean;
  posterBackgroundObjectFit: PosterBackgroundObjectFit;
  posterBackgroundObjectPosition: PosterBackgroundObjectPosition;
  posterBackgroundUserImageId: null | string;
} {
  const bg = defaultPosterBackground();

  return {
    posterBackgroundUserImageId: bg.imageId,
    posterBackgroundObjectFit: bg.objectFit,
    posterBackgroundObjectPosition: bg.objectPosition,
    posterBackgroundImageVisible: bg.imageVisible,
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
