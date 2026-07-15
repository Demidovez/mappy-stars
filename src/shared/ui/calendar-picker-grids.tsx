"use client";

import { addMonths, setMonth as setMonthDate, setYear } from "date-fns";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useCallback, useMemo } from "react";

import { cn } from "@/shared/lib/utils";
import { DROPDOWN_ITEM_HIGHLIGHT_CLASS } from "@/shared/ui/dropdown-item-interaction";
import { Button } from "@/shared/ui/shadcn/button";

export type CalendarPickerSubview = "days" | "months" | "years";

const YEARS_PER_PAGE = 12;
const MIN_YEAR = 1900;
const MAX_YEAR = 2100;
const ENGLISH_MONTH_SHORT_FORMATTER = new Intl.DateTimeFormat("en", { month: "short" });
const ENGLISH_MONTH_LONG_FORMATTER = new Intl.DateTimeFormat("en", { month: "long" });

type CalendarPickerHeaderProps = {
  month: Date;
  subview: CalendarPickerSubview;
  onMonthClick: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onYearClick: () => void;
};

export const CalendarPickerHeader = ({
  month,
  onMonthClick,
  onNext,
  onPrevious,
  onYearClick,
  subview,
}: CalendarPickerHeaderProps) => {
  const monthLabel = ENGLISH_MONTH_SHORT_FORMATTER.format(month);
  const yearLabel = String(month.getFullYear());
  const yearPageStart = getYearPageStart(month.getFullYear());
  const yearPageEnd = yearPageStart + YEARS_PER_PAGE - 1;

  return (
    <div className="flex items-center justify-between gap-1 px-2 pt-2">
      <Button
        aria-label="Previous"
        className="size-8 shrink-0 p-0"
        onClick={onPrevious}
        size="icon"
        type="button"
        variant="ghost"
      >
        <ChevronLeftIcon className="size-4" />
      </Button>

      {subview === "days" ? (
        <div className="flex min-w-0 flex-1 items-center justify-center gap-1 text-sm font-medium">
          <button
            className={cn("rounded-lg px-2 py-1 transition-colors", DROPDOWN_ITEM_HIGHLIGHT_CLASS)}
            onClick={onMonthClick}
            type="button"
          >
            {monthLabel}
          </button>
          <button
            className={cn("rounded-lg px-2 py-1 transition-colors", DROPDOWN_ITEM_HIGHLIGHT_CLASS)}
            onClick={onYearClick}
            type="button"
          >
            {yearLabel}
          </button>
        </div>
      ) : (
        <div className="min-w-0 flex-1 text-center text-sm font-medium text-foreground">
          {subview === "months" ? yearLabel : `${yearPageStart} – ${yearPageEnd}`}
        </div>
      )}

      <Button
        aria-label="Next"
        className="size-8 shrink-0 p-0"
        onClick={onNext}
        size="icon"
        type="button"
        variant="ghost"
      >
        <ChevronRightIcon className="size-4" />
      </Button>
    </div>
  );
};

type CalendarMonthGridProps = {
  month: Date;
  onSelect: (monthIndex: number) => void;
};

export const CalendarMonthGrid = ({ month, onSelect }: CalendarMonthGridProps) => {
  const monthLabels = useMemo(
    () =>
      Array.from({ length: 12 }, (_, monthIndex) => ENGLISH_MONTH_LONG_FORMATTER.format(new Date(2026, monthIndex, 1))),
    [],
  );

  const handleSelect = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      onSelect(Number(event.currentTarget.dataset.month));
    },
    [onSelect],
  );

  return (
    <div className="grid min-w-[17rem] grid-cols-2 gap-1 p-2">
      {monthLabels.map((label, monthIndex) => (
        <button
          className={cn(
            "h-9 rounded-lg px-2.5 text-sm transition-colors",
            monthIndex === month.getMonth()
              ? "bg-primary font-medium text-primary-foreground"
              : cn("text-foreground", DROPDOWN_ITEM_HIGHLIGHT_CLASS),
          )}
          data-month={monthIndex}
          key={label}
          onClick={handleSelect}
          type="button"
        >
          {label}
        </button>
      ))}
    </div>
  );
};

type CalendarYearGridProps = {
  month: Date;
  onSelect: (year: number) => void;
};

export const CalendarYearGrid = ({ month, onSelect }: CalendarYearGridProps) => {
  const pageStart = getYearPageStart(month.getFullYear());
  const years = useMemo(() => Array.from({ length: YEARS_PER_PAGE }, (_, index) => pageStart + index), [pageStart]);

  const handleSelect = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      onSelect(Number(event.currentTarget.dataset.year));
    },
    [onSelect],
  );

  return (
    <div className="grid grid-cols-3 gap-1 p-2">
      {years.map((year) => (
        <button
          className={cn(
            "h-9 rounded-lg px-2 text-sm tabular-nums transition-colors",
            year === month.getFullYear()
              ? "bg-primary font-medium text-primary-foreground"
              : cn("text-foreground", DROPDOWN_ITEM_HIGHLIGHT_CLASS),
          )}
          data-year={year}
          key={year}
          onClick={handleSelect}
          type="button"
        >
          {year}
        </button>
      ))}
    </div>
  );
};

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
  return setYear(month, year);
}
