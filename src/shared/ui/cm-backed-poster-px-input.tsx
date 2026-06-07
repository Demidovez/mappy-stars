"use client";

import { useCallback, useState, type ChangeEvent, type ComponentProps, type KeyboardEvent } from "react";

import { cmInputNumberFromPx, fontSizePxFromCm, layoutPxFromCm, parseCmNumberInput } from "../lib/poster-dimension-cm";
import { cn } from "../lib/utils";

import { Input } from "./shadcn/input";

type InputProps = ComponentProps<typeof Input>;

export type CmBackedPosterPxInputProps = Omit<InputProps, "type" | "value" | "onChange" | "onKeyDown"> & {
  /** Poster px shown as cm; `null` when multiple selection has mixed values. */
  px: number | null;
  mixedPlaceholder?: string;
  onPxChange: (nextPx: number) => void;
  pxRounding?: "layout" | "font";
  /**
   * Return `true` when the key was handled (e.g. arrow nudge) so the field can
   * sync its draft from the updated `px` prop.
   */
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => boolean | void;
  /**
   * When `px` is a poster-space offset from the layout center (integer px), tiny
   * rounding (e.g. ±1px after poster resize) can show as 0.01 cm — treat
   * `|px| <= centerOffsetSnapMaxAbsPx` as 0 cm for display only (source of truth stays cm).
   */
  centerOffsetSnapMaxAbsPx?: number;
};

function cmToRoundedPosterPx(cm: number, mode: "layout" | "font"): number {
  return mode === "font" ? fontSizePxFromCm(cm) : layoutPxFromCm(cm);
}

export function CmBackedPosterPxInput({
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
}: CmBackedPosterPxInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  let committedCm: number | null = null;

  if (px != null) {
    if (centerOffsetSnapMaxAbsPx != null && Math.abs(px) <= centerOffsetSnapMaxAbsPx) {
      committedCm = 0;
    } else {
      committedCm = cmInputNumberFromPx(px);
    }
  }

  const committed = committedCm == null ? "" : String(committedCm);
  const value = draft !== null ? draft : committed;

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

      if (cm == null) {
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

  return (
    <Input
      {...rest}
      type="number"
      step={step}
      placeholder={px == null ? mixedPlaceholder : undefined}
      disabled={disabled}
      className={cn(className)}
      value={value}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
    />
  );
}
