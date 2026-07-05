"use client";

import { type ChangeEvent, type ComponentProps, type KeyboardEvent, useCallback, useState } from "react";

import { parseCmNumberInput } from "../lib/poster-dimension-cm";
import {
  handleLineHeightPercentArrowKey,
  lineHeightMultiplierFromPercent,
  lineHeightPercentFromMultiplier,
  MAX_LINE_HEIGHT_PERCENT,
  MIN_LINE_HEIGHT_PERCENT,
} from "../lib/text-typography";

import { Input } from "./shadcn/input";

type InputProps = ComponentProps<typeof Input>;

export type LineHeightPercentInputProps = Omit<
  InputProps,
  "max" | "min" | "onChange" | "onKeyDown" | "onNumberStep" | "step" | "type" | "value"
> & {
  /** Stored line-height multiplier; `null` when multi-selection values differ. */
  lineHeight: null | number | undefined;
  mixedPlaceholder?: string;
  onKeyDown?: InputProps["onKeyDown"];
  onLineHeightChange: (multiplier: number) => void;
};

export const LineHeightPercentInput = ({
  lineHeight,
  mixedPlaceholder,
  onLineHeightChange,
  onBlur,
  onFocus,
  onKeyDown,
  className,
  disabled,
  ...rest
}: LineHeightPercentInputProps) => {
  const [draft, setDraft] = useState<null | string>(null);
  const committedPercent = lineHeight === null ? null : lineHeightPercentFromMultiplier(lineHeight);
  const committed = committedPercent === null ? "" : String(committedPercent);
  const value = draft ?? committed;

  const applyPercent = useCallback(
    (nextPercent: number) => {
      onLineHeightChange(lineHeightMultiplierFromPercent(nextPercent));
    },
    [onLineHeightChange],
  );

  const handleFocus = useCallback(
    (event: React.FocusEvent<HTMLInputElement>) => {
      setDraft(committed);
      onFocus?.(event);
    },
    [committed, onFocus],
  );

  const handleBlur = useCallback(
    (event: React.FocusEvent<HTMLInputElement>) => {
      setDraft(null);
      onBlur?.(event);
    },
    [onBlur],
  );

  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const raw = event.target.value;

      setDraft(raw);

      const percent = parseCmNumberInput(raw);

      if (percent === null) {
        return;
      }

      applyPercent(percent);
    },
    [applyPercent],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (lineHeight === null) {
        onKeyDown?.(event);

        return;
      }

      if (
        handleLineHeightPercentArrowKey(event, {
          readPercent: () => lineHeightPercentFromMultiplier(lineHeight),
          applyPercent: (nextPercent) => {
            applyPercent(nextPercent);
            setDraft(null);
          },
        })
      ) {
        return;
      }

      onKeyDown?.(event);
    },
    [applyPercent, lineHeight, onKeyDown],
  );

  const handleNumberStep = useCallback(
    (direction: "down" | "up") => {
      if (lineHeight === null) {
        return false;
      }

      return handleLineHeightPercentArrowKey(
        {
          altKey: false,
          ctrlKey: false,
          key: direction === "up" ? "ArrowUp" : "ArrowDown",
          metaKey: false,
          preventDefault() {},
          shiftKey: false,
        },
        {
          readPercent: () => lineHeightPercentFromMultiplier(lineHeight),
          applyPercent: (nextPercent) => {
            applyPercent(nextPercent);
            setDraft(null);
          },
        },
      );
    },
    [applyPercent, lineHeight],
  );

  return (
    <Input
      {...rest}
      className={className}
      disabled={disabled}
      max={MAX_LINE_HEIGHT_PERCENT}
      min={MIN_LINE_HEIGHT_PERCENT}
      onBlur={handleBlur}
      onChange={handleChange}
      onFocus={handleFocus}
      onKeyDown={handleKeyDown}
      onNumberStep={lineHeight === null ? undefined : handleNumberStep}
      placeholder={lineHeight === null ? mixedPlaceholder : undefined}
      step={1}
      type="number"
      value={value}
    />
  );
};
