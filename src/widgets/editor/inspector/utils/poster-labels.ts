import type { PosterBackgroundObjectFit, PosterBackgroundObjectPosition } from "@/shared/lib/poster-background";

export function posterBackgroundFitTranslationKey(fit: PosterBackgroundObjectFit): string {
  if (fit === "contain") {
    return "Contain (letterbox)";
  }

  if (fit === "fill") {
    return "Stretch to fill";
  }

  return "Cover (crop)";
}

export function posterBackgroundPositionTranslationKey(position: PosterBackgroundObjectPosition): string {
  const labels: Record<PosterBackgroundObjectPosition, string> = {
    center: "Center",
    top: "Top",
    bottom: "Bottom",
    left: "Left",
    right: "Right",
    topLeft: "Top left",
    topRight: "Top right",
    bottomLeft: "Bottom left",
    bottomRight: "Bottom right",
  };

  return labels[position];
}

/** ISO edge in mm → cm label consistent with poster width/height strings in the inspector. */
export function formatPosterEdgeCmFromMm(edgeMm: number): string {
  const cm = edgeMm / 10;

  return String(Math.round(cm * 100) / 100);
}
