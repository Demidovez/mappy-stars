"use client";

import { ClockIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  createTimeOptions,
  formatTimeForDisplay,
  formatTimeValue,
  parseTimeValue,
  type TimeValueParts,
} from "@/shared/lib/datetime-picker-utils";
import { cn } from "@/shared/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/shadcn/popover";

import { TimeColumn } from "./TimeColumn";

type TimePickerFieldProps = {
  value: string;
  "aria-labelledby"?: string;
  disabled?: boolean;
  open?: boolean;
  onChange: (value: string) => void;
  onBlur?: () => void;
  onOpenChange?: (open: boolean) => void;
};

const HOUR_OPTIONS = createTimeOptions(23);
const MINUTE_OPTIONS = createTimeOptions(59);
const SECOND_OPTIONS = createTimeOptions(59);

export const TimePickerField = ({
  "aria-labelledby": ariaLabelledby,
  disabled = false,
  onBlur,
  onChange,
  onOpenChange,
  open: controlledOpen,
  value,
}: TimePickerFieldProps) => {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const parts = parseTimeValue(value);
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
      setOpen(nextOpen);
    },
    [setOpen],
  );

  const updatePart = useCallback(
    (patch: Partial<TimeValueParts>) => {
      onChange(formatTimeValue({ ...parts, ...patch }));
    },
    [onChange, parts],
  );

  const handleHoursChange = useCallback((hours: number) => updatePart({ hours }), [updatePart]);
  const handleMinutesChange = useCallback((minutes: number) => updatePart({ minutes }), [updatePart]);
  const handleSecondsChange = useCallback((seconds: number) => updatePart({ seconds }), [updatePart]);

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
          <span className="min-w-0 flex-1 truncate tabular-nums text-foreground">{formatTimeForDisplay(value)}</span>
          <ClockIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto overflow-x-clip p-3">
        <div className="flex gap-4">
          <TimeColumn
            label="Hour"
            onSelect={handleHoursChange}
            open={open}
            options={HOUR_OPTIONS}
            selected={parts.hours}
          />
          <TimeColumn
            label="Min"
            onSelect={handleMinutesChange}
            open={open}
            options={MINUTE_OPTIONS}
            selected={parts.minutes}
          />
          <TimeColumn
            label="Sec"
            onSelect={handleSecondsChange}
            open={open}
            options={SECOND_OPTIONS}
            selected={parts.seconds}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
};
