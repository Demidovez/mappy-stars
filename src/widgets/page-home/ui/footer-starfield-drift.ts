import type { CSSProperties } from "react";

const DRIFT_VECTORS: Array<[number, number]> = [
  [14, -20],
  [-18, 24],
  [22, 14],
  [-12, -28],
  [8, 18],
  [-24, -10],
  [16, -8],
  [-10, 22],
  [20, -14],
  [-16, 16],
  [10, -24],
  [-20, 12],
];

export type FooterStarfieldVariant = "cta" | "nav";

export const getFooterStarfieldDriftStyle = (seed: number, variant: FooterStarfieldVariant): CSSProperties => {
  const [baseX, baseY] = DRIFT_VECTORS[seed % DRIFT_VECTORS.length] ?? [12, -16];
  const direction = variant === "nav" ? 1 : -1;
  const duration = 10 + (seed % 8) * 1.75;
  const delay = -((seed * 1.37) % 9);

  return {
    "--footer-drift-x": `${String(baseX * direction)}px`,
    "--footer-drift-y": `${String(baseY * direction)}px`,
    "--footer-drift-duration": `${duration.toFixed(2)}s`,
    "--footer-drift-delay": `${delay.toFixed(2)}s`,
  } as CSSProperties;
};
