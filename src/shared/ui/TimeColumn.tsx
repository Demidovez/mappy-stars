"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

import { cn } from "@/shared/lib/utils";
import { DROPDOWN_ITEM_HIGHLIGHT_CLASS } from "@/shared/ui/dropdown-item-interaction";
import { SimpleBarScroll } from "@/shared/ui/SimpleBarScroll";

type TimeColumnProps = {
  label: string;
  open: boolean;
  options: number[];
  selected: number;
  onSelect: (value: number) => void;
};

export const TimeColumn = ({ label, onSelect, open, options, selected }: TimeColumnProps) => {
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
