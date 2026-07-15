"use client";

import { useCallback, useMemo } from "react";

import { cn } from "@/shared/lib/utils";
import { DROPDOWN_ITEM_HIGHLIGHT_CLASS } from "@/shared/ui/dropdown-item-interaction";

import { ENGLISH_MONTH_LONG_FORMATTER } from "./calendar-picker-utils";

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
