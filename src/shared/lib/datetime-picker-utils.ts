const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_VALUE_RE = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/;

export type TimeValueParts = {
  hours: number;
  minutes: number;
  seconds: number;
};

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function resolveDisplayLocale(locale?: string): string {
  if (locale) {
    return locale;
  }

  if (typeof navigator !== "undefined" && navigator.language) {
    return navigator.language;
  }

  return "en";
}

export function parseIsoDate(value: string): Date | undefined {
  if (!ISO_DATE_RE.test(value)) {
    return undefined;
  }

  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day);

  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return undefined;
  }

  return date;
}

export function formatIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatDateForDisplay(isoDate: string, locale?: string): string {
  const parsed = parseIsoDate(isoDate);

  if (!parsed) {
    return isoDate;
  }

  return new Intl.DateTimeFormat(resolveDisplayLocale(locale), {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function parseTimeValue(value: string): TimeValueParts {
  const match = TIME_VALUE_RE.exec(value.trim());

  if (!match) {
    return { hours: 0, minutes: 0, seconds: 0 };
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = match[3] === undefined ? 0 : Number(match[3]);

  return {
    hours: clamp(hours, 0, 23),
    minutes: clamp(minutes, 0, 59),
    seconds: clamp(seconds, 0, 59),
  };
}

export function formatTimeValue(parts: TimeValueParts): string {
  return `${pad2(parts.hours)}:${pad2(parts.minutes)}:${pad2(parts.seconds)}`;
}

export function formatTimeForDisplay(value: string, locale?: string): string {
  const { hours, minutes, seconds } = parseTimeValue(value);
  const date = new Date(2000, 0, 1, hours, minutes, seconds);

  return new Intl.DateTimeFormat(resolveDisplayLocale(locale), {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

export function createTimeOptions(max: number): number[] {
  return Array.from({ length: max + 1 }, (_, index) => index);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
