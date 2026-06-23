/**
 * Formats latitude and longitude for canvas and inspector preview (two lines).
 */
export function formatCoordinatesLabel(lat: number, lon: number): string {
  const latH = lat >= 0 ? "N" : "S";
  const lonH = lon >= 0 ? "E" : "W";
  const latLine = `${Math.abs(lat).toFixed(4)}° ${latH}`;
  const lonLine = `${Math.abs(lon).toFixed(4)}° ${lonH}`;

  return `${latLine}\n${lonLine}`;
}

/** Single-line coordinates for compact UI (e.g. project cards). */
export function formatCoordinatesInline(lat: number, lon: number): string {
  const latH = lat >= 0 ? "N" : "S";
  const lonH = lon >= 0 ? "E" : "W";

  return `${Math.abs(lat).toFixed(4)}° ${latH}, ${Math.abs(lon).toFixed(4)}° ${lonH}`;
}
