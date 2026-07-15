import { type CSSProperties } from "react";

export function computeCircleBoxPct(isCircle: boolean, w: number, h: number, minSide: number): CSSProperties | null {
  if (!isCircle || w <= 0 || h <= 0) {
    return null;
  }

  return {
    left: `${((w - minSide) / (2 * w)) * 100}%`,
    top: `${((h - minSide) / (2 * h)) * 100}%`,
    width: `${(minSide / w) * 100}%`,
    height: `${(minSide / h) * 100}%`,
  };
}
