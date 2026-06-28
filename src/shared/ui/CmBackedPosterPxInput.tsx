"use client";

import { type ChangeEvent, type ComponentProps, type KeyboardEvent, useCallback, useState } from "react";

import { cmInputNumberFromPx, fontSizePxFromCm, layoutPxFromCm, parseCmNumberInput } from "../lib/poster-dimension-cm";
import { cn } from "../lib/utils";

import { Input } from "./shadcn/input";

type InputProps = ComponentProps<typeof Input>;

export type CmBackedPosterPxInputProps = Omit<
  InputProps,
  "onChange" | "onKeyDown" | "onNumberStep" | "type" | "value"
> & {
  /** Poster px shown as cm; `null` when multiple selection has mixed values. */
  px: null | number;
  /**
   * When `px` is a poster-space offset from the layout center (integer px), tiny
   * rounding (e.g. ±1px after poster resize) can show as 0.01 cm — treat
   * `|px| <= centerOffsetSnapMaxAbsPx` as 0 cm for display only (source of truth stays cm).
   */
  centerOffsetSnapMaxAbsPx?: number;
  mixedPlaceholder?: string;
  pxRounding?: "font" | "layout";
  onPxChange: (nextPx: number) => void;
  /**
   * Return `true` when the key was handled (e.g. arrow nudge) so the field can
   * sync its draft from the updated `px` prop.
   */
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => boolean | void;
};

function cmToRoundedPosterPx(cm: number, mode: "font" | "layout"): number {
  return mode === "font" ? fontSizePxFromCm(cm) : layoutPxFromCm(cm);
}

export const CmBackedPosterPxInput = ({
  px,
  mixedPlaceholder,
  onPxChange,
  pxRounding = "layout",
  onFocus,
  onBlur,
  onKeyDown,
  centerOffsetSnapMaxAbsPx,
  className,
  disabled,
  step = 0.01,
  ...rest
}: CmBackedPosterPxInputProps) => {
  const [draft, setDraft] = useState<null | string>(null);

  let committedCm: null | number = null;

  if (px !== null) {
    if (centerOffsetSnapMaxAbsPx !== undefined && Math.abs(px) <= centerOffsetSnapMaxAbsPx) {
      committedCm = 0;
    } else {
      committedCm = cmInputNumberFromPx(px);
    }
  }

  const committed = committedCm === null ? "" : String(committedCm);
  const value = draft ?? committed;

  const handleFocus = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      setDraft(committed);
      onFocus?.(e);
    },
    [committed, onFocus],
  );

  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      setDraft(null);
      onBlur?.(e);
    },
    [onBlur],
  );

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;

      setDraft(raw);

      const cm = parseCmNumberInput(raw);

      if (cm === null) {
        return;
      }

      onPxChange(cmToRoundedPosterPx(cm, pxRounding));
    },
    [onPxChange, pxRounding],
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (onKeyDown?.(e) === true) {
        setDraft(null);
      }
    },
    [onKeyDown],
  );

  const handleNumberStep = useCallback(
    (direction: "down" | "up") => {
      if (!onKeyDown) {
        return false;
      }

      const handled =
        onKeyDown({
          altKey: false,
          ctrlKey: false,
          key: direction === "up" ? "ArrowUp" : "ArrowDown",
          metaKey: false,
          preventDefault() {},
          shiftKey: false,
        } as KeyboardEvent<HTMLInputElement>) === true;

      if (handled) {
        setDraft(null);
      }

      return handled;
    },
    [onKeyDown],
  );

  return (
    <Input
      {...rest}
      className={cn(className)}
      disabled={disabled}
      onBlur={handleBlur}
      onChange={handleChange}
      onFocus={handleFocus}
      onKeyDown={handleKeyDown}
      onNumberStep={onKeyDown ? handleNumberStep : undefined}
      placeholder={px === null ? mixedPlaceholder : undefined}
      step={step}
      type="number"
      value={value}
    />
  );
};
