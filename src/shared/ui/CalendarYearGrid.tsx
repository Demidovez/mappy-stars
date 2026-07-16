"use client";

import { useCallback, useMemo } from "react";

import { cn } from "@/shared/lib/utils";
import { DROPDOWN_ITEM_HIGHLIGHT_CLASS } from "@/shared/ui/dropdown-item-interaction";

import { getYearPageStart, MAX_YEAR, MIN_YEAR, YEARS_PER_PAGE } from "./calendar-picker-utils";

type CalendarYearGridProps = {
  month: Date;
  onSelect: (year: number) => void;
};

export const CalendarYearGrid = ({ month, onSelect }: CalendarYearGridProps) => {
  const pageStart = getYearPageStart(month.getFullYear());

  // Drop years outside [MIN_YEAR, MAX_YEAR] — the last page would otherwise render
  // 2101–2103 and let the user commit a year past MAX_YEAR.
  const years = useMemo(
    () =>
      Array.from({ length: YEARS_PER_PAGE }, (_, index) => pageStart + index).filter(
        (year) => year >= MIN_YEAR && year <= MAX_YEAR,
      ),
    [pageStart],
  );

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
