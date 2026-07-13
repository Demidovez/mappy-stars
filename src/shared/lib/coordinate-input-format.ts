export type CoordinateAxis = "lat" | "lon";

export const COORDINATE_INPUT_FORMAT_OPTIONS = [
  { value: "decimal", label: "Decimal degrees" },
  { value: "dm", label: "Degrees and minutes" },
  { value: "dms", label: "Degrees, minutes, seconds" },
] as const;

export type CoordinateInputFormat = (typeof COORDINATE_INPUT_FORMAT_OPTIONS)[number]["value"];

export type CoordinateHemisphere = "E" | "N" | "S" | "W";

export type CoordinateComponents = {
  degrees: number;
  hemisphere: CoordinateHemisphere;
  minutes: number;
  seconds: number;
};

const LAT_RANGE = { min: -90, max: 90 } as const;
const LON_RANGE = { min: -180, max: 180 } as const;

function axisRange(axis: CoordinateAxis) {
  return axis === "lat" ? LAT_RANGE : LON_RANGE;
}

function defaultHemisphere(axis: CoordinateAxis, value: number): CoordinateHemisphere {
  if (axis === "lat") {
    return value >= 0 ? "N" : "S";
  }

  return value >= 0 ? "E" : "W";
}

function isValidHemisphere(hemisphere: string, axis: CoordinateAxis): hemisphere is CoordinateHemisphere {
  const letter = hemisphere.toUpperCase();

  return axis === "lat" ? letter === "N" || letter === "S" : letter === "E" || letter === "W";
}

export function coerceCoordinateInputFormat(value: unknown): CoordinateInputFormat {
  return COORDINATE_INPUT_FORMAT_OPTIONS.some((option) => option.value === value)
    ? (value as CoordinateInputFormat)
    : "decimal";
}

export function clampAxisValue(value: number, axis: CoordinateAxis): null | number {
  const { min, max } = axisRange(axis);

  if (!Number.isFinite(value) || value < min || value > max) {
    return null;
  }

  return value;
}

export function componentsToDecimal(components: CoordinateComponents, axis: CoordinateAxis): null | number {
  const { degrees, minutes, seconds, hemisphere } = components;
  const hasNegativeComponent = degrees < 0 || minutes < 0 || seconds < 0;
  const hasOutOfRangeArc = minutes >= 60 || seconds >= 60;

  if (hasNegativeComponent || hasOutOfRangeArc) {
    return null;
  }

  const maxDegrees = axis === "lat" ? 90 : 180;

  if (degrees > maxDegrees) {
    return null;
  }

  if (degrees === maxDegrees && (minutes > 0 || seconds > 0)) {
    return null;
  }

  if (!isValidHemisphere(hemisphere, axis)) {
    return null;
  }

  const magnitude = degrees + minutes / 60 + seconds / 3600;
  const signed = hemisphere === "N" || hemisphere === "E" ? magnitude : -magnitude;

  return clampAxisValue(signed, axis);
}

export function decimalToComponents(value: number, axis: CoordinateAxis): CoordinateComponents {
  const abs = Math.abs(value);
  const totalSeconds = Math.round(abs * 3600);
  const degrees = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    degrees,
    minutes,
    seconds,
    hemisphere: defaultHemisphere(axis, value),
  };
}

export function formatDecimalCoordinateInput(value: number): string {
  if (!Number.isFinite(value)) {
    return "";
  }

  return String(Number(value.toFixed(7)));
}

function replaceDecimalComma(input: string): string {
  return input.replace(/(\d),(\d)/g, "$1.$2");
}

export function parseDecimalCoordinateInput(input: string): null | number {
  const normalized = replaceDecimalComma(input.trim()).replace(/°$/, "");
  const match = normalized.match(/^([+-]?\d+(?:\.\d+)?)$/);

  if (!match) {
    return null;
  }

  const value = Number(match[1]);

  return Number.isFinite(value) ? value : null;
}

export function hemisphereOptions(axis: CoordinateAxis): ReadonlyArray<{ label: string; value: CoordinateHemisphere }> {
  return axis === "lat"
    ? [
        { value: "N", label: "N" },
        { value: "S", label: "S" },
      ]
    : [
        { value: "E", label: "E" },
        { value: "W", label: "W" },
      ];
}
