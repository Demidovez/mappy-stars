"use client";

import { CalendarIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { formatDateForDisplay, formatIsoDate, parseIsoDate } from "@/shared/lib/datetime-picker-utils";
import { cn } from "@/shared/lib/utils";
import {
  applyMonthSelection,
  applyYearSelection,
  CalendarMonthGrid,
  CalendarPickerHeader,
  type CalendarPickerSubview,
  CalendarYearGrid,
  shiftVisibleMonth,
} from "@/shared/ui/calendar-picker-grids";
import { Button } from "@/shared/ui/shadcn/button";
import { Calendar } from "@/shared/ui/shadcn/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/shadcn/popover";

type DatePickerFieldProps = {
  value: string;
  "aria-labelledby"?: string;
  disabled?: boolean;
  open?: boolean;
  onChange: (value: string) => void;
  onBlur?: () => void;
  onOpenChange?: (open: boolean) => void;
};

export const DatePickerField = ({
  "aria-labelledby": ariaLabelledby,
  disabled = false,
  onBlur,
  onChange,
  onOpenChange,
  open: controlledOpen,
  value,
}: DatePickerFieldProps) => {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [month, setMonth] = useState<Date>(() => parseIsoDate(value) ?? new Date());
  const [subview, setSubview] = useState<CalendarPickerSubview>("days");
  const initialValueRef = useRef(value);
  const selectedDate = parseIsoDate(value);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;
  const onOpenChangeRef = useRef(onOpenChange);

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);

  useEffect(() => {
    return () => {
      onOpenChangeRef.current?.(false);
    };
  }, []);

  const setOpen = useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(nextOpen);
      }

      onOpenChange?.(nextOpen);

      if (!nextOpen) {
        onBlur?.();
      }
    },
    [isControlled, onBlur, onOpenChange],
  );

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        initialValueRef.current = value;
        setMonth(parseIsoDate(value) ?? new Date());
        setSubview("days");
      }

      setOpen(nextOpen);
    },
    [setOpen, value],
  );

  const handleSelect = useCallback(
    (date: Date | undefined) => {
      if (!date) {
        return;
      }

      onChange(formatIsoDate(date));
      setOpen(false);
    },
    [onChange, setOpen],
  );

  const handleToday = useCallback(() => {
    onChange(formatIsoDate(new Date()));
    setOpen(false);
  }, [onChange, setOpen]);

  const handleClear = useCallback(() => {
    onChange(initialValueRef.current);
    setOpen(false);
  }, [onChange, setOpen]);

  const handlePrevious = useCallback(() => {
    setMonth((current) => shiftVisibleMonth(current, subview, -1));
  }, [subview]);

  const handleNext = useCallback(() => {
    setMonth((current) => shiftVisibleMonth(current, subview, 1));
  }, [subview]);

  const handleMonthSelect = useCallback((monthIndex: number) => {
    setMonth((current) => applyMonthSelection(current, monthIndex));
    setSubview("days");
  }, []);

  const handleYearSelect = useCallback((year: number) => {
    setMonth((current) => applyYearSelection(current, year));
    setSubview("months");
  }, []);

  const handleMonthClick = useCallback(() => {
    setSubview("months");
  }, []);

  const handleYearClick = useCallback(() => {
    setSubview("years");
  }, []);

  return (
    <Popover onOpenChange={handleOpenChange} open={open}>
      <PopoverTrigger asChild>
        <button
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-labelledby={ariaLabelledby}
          className={cn(
            "flex h-9 w-full min-w-0 items-center gap-2 rounded-xl border border-input bg-transparent px-2.5 py-1 text-left text-base transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30",
          )}
          disabled={disabled}
          type="button"
        >
          <span className="min-w-0 flex-1 truncate tabular-nums text-foreground">{formatDateForDisplay(value)}</span>
          <CalendarIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <CalendarPickerHeader
          month={month}
          onMonthClick={handleMonthClick}
          onNext={handleNext}
          onPrevious={handlePrevious}
          onYearClick={handleYearClick}
          subview={subview}
        />

        {subview === "days" ? (
          <Calendar
            classNames={{
              month_caption: "hidden",
              nav: "hidden",
            }}
            mode="single"
            month={month}
            onMonthChange={setMonth}
            onSelect={handleSelect}
            selected={selectedDate}
          />
        ) : null}

        {subview === "months" ? <CalendarMonthGrid month={month} onSelect={handleMonthSelect} /> : null}

        {subview === "years" ? <CalendarYearGrid month={month} onSelect={handleYearSelect} /> : null}

        <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2">
          <Button className="h-8 px-2 text-primary" onClick={handleClear} size="sm" type="button" variant="ghost">
            Clear
          </Button>
          <Button className="h-8 px-2 text-primary" onClick={handleToday} size="sm" type="button" variant="ghost">
            Today
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};
