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
