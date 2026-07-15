"use client";

import { ClockIcon } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import {
  createTimeOptions,
  formatTimeForDisplay,
  formatTimeValue,
  parseTimeValue,
  type TimeValueParts,
} from "@/shared/lib/datetime-picker-utils";
import { cn } from "@/shared/lib/utils";
import { DROPDOWN_ITEM_HIGHLIGHT_CLASS } from "@/shared/ui/dropdown-item-interaction";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/shadcn/popover";
import { SimpleBarScroll } from "@/shared/ui/SimpleBarScroll";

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

type TimeColumnProps = {
  label: string;
  open: boolean;
  options: number[];
  selected: number;
  onSelect: (value: number) => void;
};

const TimeColumn = ({ label, onSelect, open, options, selected }: TimeColumnProps) => {
  const selectedRef = useRef<HTMLButtonElement>(null);
  const scrollableRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const scrollable = scrollableRef.current;
    const selectedButton = selectedRef.current;

    if (!scrollable || !selectedButton) {
      return;
    }

    const targetTop = selectedButton.offsetTop - scrollable.clientHeight / 2 + selectedButton.offsetHeight / 2;

    scrollable.scrollTop = Math.max(0, targetTop);
  }, [open, selected]);

  const handleOptionClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      const value = Number(event.currentTarget.dataset.value);

      onSelect(value);
    },
    [onSelect],
  );

  return (
    <div className="flex w-14 shrink-0 flex-col">
      <div className="pb-2 text-center text-xs text-muted-foreground">{label}</div>
      <SimpleBarScroll
        className="editor-simplebar--time-column h-[200px] w-full"
        key={open ? "open" : "closed"}
        scrollableNodeProps={{ ref: scrollableRef }}
      >
        <div className="flex flex-col items-center gap-1 pb-1">
          {options.map((option) => {
            const isSelected = option === selected;

            return (
              <button
                className={cn(
                  "h-8 w-11 rounded-lg text-sm tabular-nums transition-colors",
                  isSelected
                    ? "bg-primary font-medium text-primary-foreground"
                    : cn("text-foreground", DROPDOWN_ITEM_HIGHLIGHT_CLASS),
                )}
                data-value={option}
                key={option}
                onClick={handleOptionClick}
                ref={isSelected ? selectedRef : undefined}
                type="button"
              >
                {String(option).padStart(2, "0")}
              </button>
            );
          })}
        </div>
      </SimpleBarScroll>
    </div>
  );
};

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
