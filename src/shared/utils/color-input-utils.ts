export const FALLBACK = { r: 0, g: 0, b: 0, a: 1 };
export const POPOVER_WIDTH_PX = 288;
export const POPOVER_GAP_PX = 8;
export const VIEWPORT_MARGIN_PX = 8;

export function rgbToHexDigits(r: number, g: number, b: number): string {
  return [r, g, b].map((channel) => channel.toString(16).padStart(2, "0").toUpperCase()).join("");
}
