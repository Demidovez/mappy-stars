export const COORDINATE_FORMAT_OPTIONS = [
  { value: "decimal" },
  { value: "decimal-2" },
  { value: "dm" },
  { value: "dms" },
  { value: "compact" },
  { value: "signed" },
] as const;

export type CoordinateFormat = (typeof COORDINATE_FORMAT_OPTIONS)[number]["value"];

export const LOCATION_DESCRIPTION_SEPARATOR_OPTIONS = [
  { value: "newline" },
  { value: "bullet" },
  { value: "dash" },
  { value: "comma" },
  { value: "pipe" },
] as const;

export type LocationDescriptionSeparator = (typeof LOCATION_DESCRIPTION_SEPARATOR_OPTIONS)[number]["value"];

export function coerceCoordinateFormat(value: unknown): CoordinateFormat {
  return COORDINATE_FORMAT_OPTIONS.some((option) => option.value === value) ? (value as CoordinateFormat) : "decimal";
}

export function coerceLocationDescriptionSeparator(value: unknown): LocationDescriptionSeparator {
  return LOCATION_DESCRIPTION_SEPARATOR_OPTIONS.some((option) => option.value === value)
    ? (value as LocationDescriptionSeparator)
    : "newline";
}

function formatDecimalCoordinate(
  value: number,
  positiveHemisphere: string,
  negativeHemisphere: string,
  decimals = 4,
): string {
  const hemisphere = value >= 0 ? positiveHemisphere : negativeHemisphere;

  return `${Math.abs(value).toFixed(decimals)}° ${hemisphere}`;
}

function formatDmCoordinate(value: number, positiveHemisphere: string, negativeHemisphere: string): string {
  const totalThousandthsOfMinutes = Math.round(Math.abs(value) * 60_000);
  const degrees = Math.floor(totalThousandthsOfMinutes / 60_000);
  const minutes = (totalThousandthsOfMinutes % 60_000) / 1000;
  const hemisphere = value >= 0 ? positiveHemisphere : negativeHemisphere;

  return `${degrees}° ${minutes.toFixed(3)}′ ${hemisphere}`;
}

function formatDmsCoordinate(value: number, positiveHemisphere: string, negativeHemisphere: string): string {
  const totalSeconds = Math.round(Math.abs(value) * 3600);
  const degrees = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const hemisphere = value >= 0 ? positiveHemisphere : negativeHemisphere;

  return `${degrees}° ${String(minutes).padStart(2, "0")}′ ${String(seconds).padStart(2, "0")}″ ${hemisphere}`;
}

/**
 * Formats latitude and longitude for canvas and export.
 */
export function formatCoordinatesLabel(lat: number, lon: number, format: CoordinateFormat = "decimal"): string {
  const decimalLat = formatDecimalCoordinate(lat, "N", "S");
  const decimalLon = formatDecimalCoordinate(lon, "E", "W");

  if (format === "compact") {
    return `${decimalLat}, ${decimalLon}`;
  }

  if (format === "signed") {
    return `${lat >= 0 ? "+" : ""}${lat.toFixed(4)}, ${lon >= 0 ? "+" : ""}${lon.toFixed(4)}`;
  }

  if (format === "decimal-2") {
    return `${formatDecimalCoordinate(lat, "N", "S", 2)}\n${formatDecimalCoordinate(lon, "E", "W", 2)}`;
  }

  if (format === "dm") {
    return `${formatDmCoordinate(lat, "N", "S")}\n${formatDmCoordinate(lon, "E", "W")}`;
  }

  if (format === "dms") {
    return `${formatDmsCoordinate(lat, "N", "S")}\n${formatDmsCoordinate(lon, "E", "W")}`;
  }

  return `${decimalLat}\n${decimalLon}`;
}

function locationSeparatorValue(separator: Exclude<LocationDescriptionSeparator, "newline">): string {
  switch (separator) {
    case "bullet":
      return " · ";
    case "dash":
      return " — ";
    case "comma":
      return ", ";
    case "pipe":
      return " | ";
  }
}

function formatCoordinatesPair(lat: number, lon: number, format: CoordinateFormat): string {
  return formatCoordinatesLabel(lat, lon, format).split("\n").join(", ");
}

export function formatCoordinatesDisplayLines(
  lat: number,
  lon: number,
  format: CoordinateFormat,
  locationDescription?: string,
  locationSeparator: LocationDescriptionSeparator = "newline",
  showLocation = true,
  showCoordinates = true,
): string[] {
  const coordinatesText = formatCoordinatesPair(lat, lon, format);
  const description = locationDescription?.trim();

  if (!showLocation || !description) {
    return showCoordinates ? [coordinatesText] : [];
  }

  if (!showCoordinates) {
    return [description];
  }

  if (locationSeparator === "newline") {
    return [description, coordinatesText];
  }

  return [`${description}${locationSeparatorValue(locationSeparator)}${coordinatesText}`];
}

/** Single-line coordinates for compact UI (e.g. project cards). */
export function formatCoordinatesInline(lat: number, lon: number): string {
  return formatCoordinatesLabel(lat, lon, "compact");
}
