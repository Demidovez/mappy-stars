"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { DROPDOWN_ITEM_HIGHLIGHT_CLASS } from "@/shared/ui/dropdown-item-interaction";
import { Button } from "@/shared/ui/shadcn/button";

import {
  type CalendarPickerSubview,
  ENGLISH_MONTH_SHORT_FORMATTER,
  getYearPageStart,
  YEARS_PER_PAGE,
} from "./calendar-picker-utils";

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
