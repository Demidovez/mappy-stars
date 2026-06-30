"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Color } from "react-beautiful-color";
import { createPortal } from "react-dom";

import { useColorPickerPopover } from "../hooks/useColorPickerPopover";
import { formatHexColor, hexColorsEqual, parseHexColor } from "../lib/color";
import { useLocale } from "../lib/i18n";
import { cn } from "../lib/utils";
import { FALLBACK, rgbToHexDigits } from "../utils/color-input-utils";

import { ColorPickerPopover } from "./ColorPickerPopover";
import { Input } from "./shadcn/input";
import { Slider } from "./shadcn/slider";

export interface ColorInputProps {
  value: string;
  className?: string;
  disabled?: boolean;
  /** When true, alpha is fixed at 1: no opacity slider (e.g. poster print background). */
  hideOpacity?: boolean;
  onChange: (next: string) => void;
  /** Called when the hex text field loses focus (after commit). */
  onBlur?: () => void;
  /** Called when the floating picker closes (outside click, Escape, swatch toggle). Host may start persist / autosave. */
  onPickerDismiss?: () => void;
  /** Called when the floating picker opens. Host may pause autosave while dragging. */
  onPickerOpen?: () => void;
}

export const ColorInput = ({
  value,
  onChange,
  onBlur,
  onPickerOpen,
  onPickerDismiss,
  className,
  disabled,
  hideOpacity = false,
}: ColorInputProps) => {
  const { t } = useLocale();
  const pickerAlphaRef = useRef(1);
  const onChangeRef = useRef(onChange);
  const parsed = useMemo(() => parseHexColor(value) ?? FALLBACK, [value]);

  const { anchorRowRef, dismiss, open, pickerOpen, popoverRect, popoverRef } = useColorPickerPopover({
    onPickerOpen,
    onPickerDismiss,
  });

  const [pickerColor, setPickerColor] = useState(
    () =>
      new Color({
        type: "hex",
        value: `#${rgbToHexDigits(FALLBACK.r, FALLBACK.g, FALLBACK.b)}`,
      }),
  );

  const [hexFocus, setHexFocus] = useState(false);
  const [hexDraft, setHexDraft] = useState("");
  const hexDisplay = hexFocus ? hexDraft : rgbToHexDigits(parsed.r, parsed.g, parsed.b);
  const effectiveAlpha = hideOpacity ? 1 : parsed.a;
  const opacityPercent = Math.round(effectiveAlpha * 100);
  const rgbaCss = `rgba(${parsed.r},${parsed.g},${parsed.b},${effectiveAlpha})`;

  useLayoutEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useLayoutEffect(() => {
    pickerAlphaRef.current = hideOpacity ? 1 : parsed.a;
  }, [hideOpacity, parsed.a]);

  useEffect(() => {
    if (!hideOpacity) {
      return;
    }

    if (parsed.a >= 1 - 1 / 255) {
      return;
    }

    const next = formatHexColor(parsed.r, parsed.g, parsed.b, 1);

    if (!hexColorsEqual(next, value)) {
      onChangeRef.current(next);
    }
  }, [hideOpacity, parsed.a, parsed.r, parsed.g, parsed.b, value]);

  const commitHex = useCallback(
    (digits: string) => {
      const upper = digits
        .toUpperCase()
        .replace(/[^0-9A-F]/g, "")
        .slice(0, 6);

      if (upper.length !== 6) {
        return;
      }

      const r = parseInt(upper.slice(0, 2), 16);
      const g = parseInt(upper.slice(2, 4), 16);
      const b = parseInt(upper.slice(4, 6), 16);
      const next = formatHexColor(r, g, b, hideOpacity ? 1 : parsed.a);

      if (hexColorsEqual(next, value)) {
        return;
      }

      onChangeRef.current(next);
    },
    [hideOpacity, parsed.a, value],
  );

  const handleHexBlur = useCallback(() => {
    setHexFocus(false);

    const upper = hexDraft
      .toUpperCase()
      .replace(/[^0-9A-F]/g, "")
      .slice(0, 6);

    if (upper.length === 3) {
      const expanded = upper
        .split("")
        .map((c) => c + c)
        .join("");

      setHexDraft(expanded);
      commitHex(expanded);
    } else if (upper.length === 6) {
      commitHex(upper);
    } else {
      setHexDraft("");
    }

    onBlur?.();
  }, [hexDraft, commitHex, onBlur]);

  const handlePickerColorChange = useCallback(
    (next: Color) => {
      setPickerColor(next);

      const { r, g, b } = next.getRgb();
      const formatted = formatHexColor(r, g, b, hideOpacity ? 1 : pickerAlphaRef.current);

      if (hexColorsEqual(formatted, value)) {
        return;
      }

      onChangeRef.current(formatted);
    },
    [hideOpacity, value],
  );

  const openPicker = useCallback(() => {
    if (disabled) {
      return;
    }

    setPickerColor(
      new Color({
        type: "hex",
        value: `#${rgbToHexDigits(parsed.r, parsed.g, parsed.b)}`,
      }),
    );
    open();
  }, [disabled, parsed.r, parsed.g, parsed.b, open]);

  const handleSwatchClick = useCallback(() => {
    if (pickerOpen) {
      dismiss();
    } else {
      openPicker();
    }
  }, [pickerOpen, dismiss, openPicker]);

  const handleHexFocus = useCallback(() => {
    setHexFocus(true);
    setHexDraft(rgbToHexDigits(parsed.r, parsed.g, parsed.b));
  }, [parsed.r, parsed.g, parsed.b]);

  const handleHexChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = e.target.value
        .toUpperCase()
        .replace(/[^0-9A-F]/g, "")
        .slice(0, 6);

      setHexDraft(next);

      if (next.length === 6) {
        commitHex(next);
      }
    },
    [commitHex],
  );

  const handleOpacityChange = useCallback(
    (values: number[]) => {
      const next = values[0];

      if (typeof next !== "number") {
        return;
      }

      const formatted = formatHexColor(parsed.r, parsed.g, parsed.b, next / 100);

      if (hexColorsEqual(formatted, value)) {
        return;
      }

      onChangeRef.current(formatted);
    },
    [parsed.r, parsed.g, parsed.b, value],
  );

  const pickerPanel =
    pickerOpen && popoverRect ? (
      <ColorPickerPopover
        color={pickerColor}
        onChange={handlePickerColorChange}
        popoverRect={popoverRect}
        popoverRef={popoverRef}
      />
    ) : null;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center gap-2" ref={anchorRowRef}>
        <button
          aria-expanded={pickerOpen}
          aria-label={t("colorSwatchOpenPicker")}
          className={cn(
            "relative h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-input outline-none transition-opacity",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            "disabled:pointer-events-none disabled:opacity-50",
          )}
          disabled={disabled}
          onClick={handleSwatchClick}
          type="button"
        >
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: "repeating-conic-gradient(hsl(var(--muted)) 0% 25%, hsl(var(--background)) 0% 50%)",
              backgroundSize: "8px 8px",
            }}
          />
          <div className="absolute inset-0" style={{ backgroundColor: rgbaCss }} />
        </button>
        <div
          className={cn(
            "flex h-9 min-w-0 flex-1 items-stretch overflow-hidden rounded-xl border border-input bg-transparent dark:bg-transparent",
            disabled && "pointer-events-none opacity-50",
          )}
        >
          <span className="flex shrink-0 items-center self-stretch bg-transparent pl-2.5 text-sm text-muted-foreground tabular-nums dark:bg-transparent">
            #
          </span>
          <Input
            aria-label={t("colorHexInputAria")}
            autoComplete="off"
            className="h-full min-w-0 flex-1 border-0 bg-transparent px-1.5 py-0 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent md:text-sm"
            disabled={disabled}
            inputMode="text"
            maxLength={6}
            onBlur={handleHexBlur}
            onChange={handleHexChange}
            onFocus={handleHexFocus}
            spellCheck={false}
            type="text"
            value={hexDisplay}
          />
        </div>
      </div>

      {typeof document !== "undefined" && pickerPanel ? createPortal(pickerPanel, document.body) : null}

      {!hideOpacity ? (
        <div className="flex flex-col gap-1.5 pb-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{t("colorOpacityPercent")}</span>
            <span className="tabular-nums">{opacityPercent}%</span>
          </div>
          <Slider
            aria-label={t("colorOpacityPercent")}
            disabled={disabled}
            max={100}
            min={0}
            onValueChange={handleOpacityChange}
            step={1}
            value={[opacityPercent]}
          />
        </div>
      ) : null}
    </div>
  );
};
