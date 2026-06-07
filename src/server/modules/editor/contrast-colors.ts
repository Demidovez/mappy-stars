import { normalizeColor } from "./normalize-primitives";

export function dividerStrokeColorForCanvas(backgroundColor: string): string {
  const hex = normalizeColor(backgroundColor, "#ffffff");
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);

  if (!m) {
    return "#000000";
  }

  const r = Number.parseInt(m[1] ?? "0", 16);
  const g = Number.parseInt(m[2] ?? "0", 16);
  const b = Number.parseInt(m[3] ?? "0", 16);
  const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  return l < 0.2 ? "#ffffff" : "#000000";
}

/** Map interior from poster, then star color from map (same rule as divider stroke). */
export function starMapContrastColorsFromPosterBackground(posterBgInput: unknown): {
  mapBackground: string;
  starColor: string;
} {
  const posterBg = normalizeColor(posterBgInput ?? "#ffffff", "#ffffff");
  const mapBackground = dividerStrokeColorForCanvas(posterBg);
  const starColor = dividerStrokeColorForCanvas(mapBackground);

  return { mapBackground, starColor };
}
