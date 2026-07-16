import { addMonths, setMonth as setMonthDate, setYear } from "date-fns";

export type CalendarPickerSubview = "days" | "months" | "years";

export const YEARS_PER_PAGE = 12;
export const MIN_YEAR = 1900;
export const MAX_YEAR = 2100;
export const ENGLISH_MONTH_SHORT_FORMATTER = new Intl.DateTimeFormat("en", { month: "short" });
export const ENGLISH_MONTH_LONG_FORMATTER = new Intl.DateTimeFormat("en", { month: "long" });

export function getYearPageStart(year: number): number {
  const clampedYear = Math.min(MAX_YEAR, Math.max(MIN_YEAR, year));
  const offset = clampedYear - MIN_YEAR;

  return MIN_YEAR + Math.floor(offset / YEARS_PER_PAGE) * YEARS_PER_PAGE;
}

export function shiftVisibleMonth(month: Date, subview: CalendarPickerSubview, direction: -1 | 1): Date {
  if (subview === "days") {
    return addMonths(month, direction);
  }

  if (subview === "months") {
    return setYear(month, month.getFullYear() + direction);
  }

  const nextYear = month.getFullYear() + direction * YEARS_PER_PAGE;

  return setYear(month, Math.min(MAX_YEAR, Math.max(MIN_YEAR, nextYear)));
}

export function applyMonthSelection(month: Date, monthIndex: number): Date {
  return setMonthDate(month, monthIndex);
}

export function applyYearSelection(month: Date, year: number): Date {
  return setYear(month, Math.min(MAX_YEAR, Math.max(MIN_YEAR, year)));
}
