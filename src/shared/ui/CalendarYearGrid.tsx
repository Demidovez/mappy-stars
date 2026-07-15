"use client";

import { useCallback, useMemo } from "react";

import { cn } from "@/shared/lib/utils";
import { DROPDOWN_ITEM_HIGHLIGHT_CLASS } from "@/shared/ui/dropdown-item-interaction";

import { getYearPageStart, YEARS_PER_PAGE } from "./calendar-picker-utils";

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
