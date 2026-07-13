import type { CoordinatesElement, DateElement, EditorElement, StarMapElement } from "@/entities/project";

export const DATE_FORMATS = [
  "long",
  "short",
  "numeric",
  "day-month-long",
  "day-month-short",
  "day-month-numeric",
  "day-month-dotted",
  "iso",
] as const;

export type DateFormat = (typeof DATE_FORMATS)[number];

export const DATE_TIME_SEPARATOR_OPTIONS = [
  { value: "space", label: "Space" },
  { value: "pipe", label: "Vertical line" },
  { value: "newline", label: "New line" },
  { value: "time-parentheses", label: "Time in parentheses" },
] as const;

export type DateTimeSeparator = (typeof DATE_TIME_SEPARATOR_OPTIONS)[number]["value"];

type DateTimeVisibility = {
  dateTimeSeparator?: DateTimeSeparator;
  showDate?: boolean;
  showTime?: boolean;
};

export const FALLBACK_COORDINATES = {
  lat: 48.8566,
  lon: 2.3522,
} as const;

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function normalizeTime(value: string | undefined): string {
  const match = value?.match(/^(\d{2}):(\d{2})/);

  return match ? `${match[1]}:${match[2]}` : "00:00";
}

export function coerceDateTimeSeparator(value: unknown): DateTimeSeparator {
  return DATE_TIME_SEPARATOR_OPTIONS.some((option) => option.value === value) ? (value as DateTimeSeparator) : "space";
}

function formatDate(date: string, parsed: Date, format: DateFormat): string {
  switch (format) {
    case "numeric":
      return new Intl.DateTimeFormat("en-US").format(parsed);
    case "short":
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(parsed);
    case "day-month-long":
      return new Intl.DateTimeFormat("en-GB", { dateStyle: "long" }).format(parsed);
    case "day-month-short":
      return new Intl.DateTimeFormat("en-GB", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(parsed);
    case "day-month-numeric":
      return new Intl.DateTimeFormat("en-GB").format(parsed);
    case "day-month-dotted":
      return new Intl.DateTimeFormat("en-GB").format(parsed).replaceAll("/", ".");
    case "iso":
      return date;
    case "long":
      return new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(parsed);
  }
}

export function formatStarMapDateTime(
  date: string,
  format: DateFormat,
  time: string,
  { dateTimeSeparator = "space", showDate = true, showTime = true }: DateTimeVisibility = {},
): string {
  const parsed = new Date(date);
  const dateLabel = showDate ? (Number.isNaN(parsed.getTime()) ? date : formatDate(date, parsed, format)) : null;
  const timeLabel = showTime ? normalizeTime(time) : null;

  if (!dateLabel || !timeLabel) {
    return dateLabel ?? timeLabel ?? "";
  }

  switch (dateTimeSeparator) {
    case "pipe":
      return `${dateLabel} | ${timeLabel}`;
    case "newline":
      return `${dateLabel}\n${timeLabel}`;
    case "time-parentheses":
      return `${dateLabel} (${timeLabel})`;
    case "space":
      return `${dateLabel} ${timeLabel}`;
  }
}

export function findStarMapSource(
  elements: readonly EditorElement[],
  starMapSourceElementId: null | string,
): StarMapElement | undefined {
  if (starMapSourceElementId) {
    const selected = elements.find(
      (element): element is StarMapElement => element.type === "star-map" && element.id === starMapSourceElementId,
    );

    if (selected) {
      return selected;
    }
  }

  return elements.find((element): element is StarMapElement => element.type === "star-map");
}

export function resolveDateSource(
  element: DateElement,
  elements: readonly EditorElement[],
): { date: string; time: string } {
  const source = findStarMapSource(elements, element.config.starMapSourceElementId ?? null);

  return source
    ? {
        date: source.config.date,
        time: normalizeTime(source.config.time),
      }
    : {
        date: todayIsoDate(),
        time: "00:00",
      };
}

export function resolveCoordinatesSource(
  element: CoordinatesElement,
  elements: readonly EditorElement[],
): { lat: number; lon: number } {
  const source = findStarMapSource(elements, element.config.starMapSourceElementId ?? null);

  return source
    ? {
        lat: source.config.lat,
        lon: source.config.lon,
      }
    : FALLBACK_COORDINATES;
}

export function resolveStarMapLocationLabel(
  starMapSourceElementId: null | string | undefined,
  elements: readonly EditorElement[],
): string {
  const source = findStarMapSource(elements, starMapSourceElementId ?? null);
  const label = source?.config.locationLabel?.trim();

  return label ?? "";
}

export function resolveCoordinatesLocationDescription(
  element: CoordinatesElement,
  elements: readonly EditorElement[],
): string {
  const manualDescription = element.config.locationDescription?.trim() ?? "";

  if (element.config.useStarMapLocationLabel) {
    const searchLabel = resolveStarMapLocationLabel(element.config.starMapSourceElementId, elements);

    return searchLabel || manualDescription;
  }

  return manualDescription;
}
