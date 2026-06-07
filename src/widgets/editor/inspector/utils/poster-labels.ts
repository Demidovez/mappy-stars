import type { PosterBackgroundObjectFit, PosterBackgroundObjectPosition } from "@/shared/lib/poster-background";

export function posterBackgroundFitTranslationKey(fit: PosterBackgroundObjectFit): string {
  if (fit === "contain") {
    return "posterBackgroundObjectFitContain";
  }

  if (fit === "fill") {
    return "posterBackgroundObjectFitFill";
  }

  return "posterBackgroundObjectFitCover";
}

export function posterBackgroundPositionTranslationKey(position: PosterBackgroundObjectPosition): string {
  const keys: Record<PosterBackgroundObjectPosition, string> = {
    center: "posterBackgroundPositionCenter",
    top: "posterBackgroundPositionTop",
    bottom: "posterBackgroundPositionBottom",
    left: "posterBackgroundPositionLeft",
    right: "posterBackgroundPositionRight",
    topLeft: "posterBackgroundPositionTopLeft",
    topRight: "posterBackgroundPositionTopRight",
    bottomLeft: "posterBackgroundPositionBottomLeft",
    bottomRight: "posterBackgroundPositionBottomRight",
  };

  return keys[position];
}

/** ISO edge in mm → cm label consistent with poster width/height strings in the inspector. */
export function formatPosterEdgeCmFromMm(edgeMm: number): string {
  const cm = edgeMm / 10;

  return String(Math.round(cm * 100) / 100);
}
