"use client";

import { Pipette } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Color, ColorPicker } from "react-beautiful-color";
import { createPortal } from "react-dom";

import { formatHexColor, parseHexColor } from "../lib/color";
import { useLocale } from "../lib/i18n";
import { cn } from "../lib/utils";

import { Input } from "./shadcn/input";
import { Slider } from "./shadcn/slider";

const FALLBACK = { r: 0, g: 0, b: 0, a: 1 };
const POPOVER_WIDTH_PX = 288;
const POPOVER_GAP_PX = 8;
const VIEWPORT_MARGIN_PX = 8;

export interface ColorInputProps {
  value: string;
  className?: string;
  disabled?: boolean;
  /** When true, alpha is fixed at 1: no opacity slider (e.g. poster print background). */
  hideOpacity?: boolean;
  onChange: (next: string) => void;
  /** Called when the floating picker closes (outside click, Escape, swatch toggle). Host may start persist / autosave. */
  onPickerDismiss?: () => void;
  /** Called when the floating picker opens. Host may pause autosave while dragging. */
  onPickerOpen?: () => void;
}

export const ColorInput = ({
  value,
  onChange,
  onPickerOpen,
  onPickerDismiss,
  className,
  disabled,
  hideOpacity = false,
}: ColorInputProps) => {
  const { t } = useLocale();
  const anchorRowRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const pickerAlphaRef = useRef(1);
  const onChangeRef = useRef(onChange);
  const onPickerOpenRef = useRef(onPickerOpen);
  const onPickerDismissRef = useRef(onPickerDismiss);
  const parsed = useMemo(() => parseHexColor(value) ?? FALLBACK, [value]);
  const [pickerOpen, setPickerOpen] = useState(false);

  const [popoverRect, setPopoverRect] = useState<null | {
    left: number;
    top: number;
    width: number;
  }>(null);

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
    onPickerOpenRef.current = onPickerOpen;
  }, [onPickerOpen]);

  useLayoutEffect(() => {
    onPickerDismissRef.current = onPickerDismiss;
  }, [onPickerDismiss]);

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

    onChangeRef.current(formatHexColor(parsed.r, parsed.g, parsed.b, 1));
  }, [hideOpacity, parsed.a, parsed.r, parsed.g, parsed.b]);

  const dismissPicker = useCallback(() => {
    onPickerDismissRef.current?.();
    setPickerOpen(false);
  }, []);

  const layoutPopover = useCallback(() => {
    const row = anchorRowRef.current;

    if (!row) {
      return;
    }

    const r = row.getBoundingClientRect();
    const width = Math.min(POPOVER_WIDTH_PX, window.innerWidth - VIEWPORT_MARGIN_PX * 2);
    const left = Math.min(Math.max(VIEWPORT_MARGIN_PX, r.left), window.innerWidth - width - VIEWPORT_MARGIN_PX);

    setPopoverRect({
      top: r.bottom + POPOVER_GAP_PX,
      left,
      width,
    });
  }, []);

  useLayoutEffect(() => {
    if (pickerOpen) {
      layoutPopover();
    }
  }, [pickerOpen, layoutPopover]);

  useEffect(() => {
    if (!pickerOpen) {
      return;
    }

    const onResize = () => {
      layoutPopover();
    };

    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
    };
  }, [pickerOpen, layoutPopover]);

  useEffect(() => {
    if (!pickerOpen) {
      return;
    }

    const onMouseDown = (event: MouseEvent) => {
      const node = event.target as Node;

      if (popoverRef.current?.contains(node)) {
        return;
      }

      if (anchorRowRef.current?.contains(node)) {
        return;
      }

      dismissPicker();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dismissPicker();
      }
    };

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [pickerOpen, dismissPicker]);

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

      onChangeRef.current(formatHexColor(r, g, b, hideOpacity ? 1 : parsed.a));
    },
    [hideOpacity, parsed.a],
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

      return;
    }

    if (upper.length === 6) {
      commitHex(upper);

      return;
    }

    setHexDraft("");
  }, [hexDraft, commitHex]);

  const handlePickerColorChange = useCallback(
    (next: Color) => {
      setPickerColor(next);

      const { r, g, b } = next.getRgb();

      onChangeRef.current(formatHexColor(r, g, b, hideOpacity ? 1 : pickerAlphaRef.current));
    },
    [hideOpacity],
  );

  const openPicker = useCallback(() => {
    if (disabled) {
      return;
    }

    onPickerOpenRef.current?.();
    setPickerColor(
      new Color({
        type: "hex",
        value: `#${rgbToHexDigits(parsed.r, parsed.g, parsed.b)}`,
      }),
    );
    layoutPopover();
    setPickerOpen(true);
  }, [disabled, parsed.r, parsed.g, parsed.b, layoutPopover]);

  const handleSwatchClick = useCallback(() => {
    if (pickerOpen) {
      dismissPicker();
    } else {
      openPicker();
    }
  }, [pickerOpen, dismissPicker, openPicker]);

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

      onChangeRef.current(formatHexColor(parsed.r, parsed.g, parsed.b, next / 100));
    },
    [parsed.r, parsed.g, parsed.b],
  );

  const pickerPanel =
    pickerOpen && popoverRect ? (
      <div
        aria-label={t("colorSwatchOpenPicker")}
        className={cn("touch-none bg-transparent")}
        ref={popoverRef}
        role="dialog"
        style={{
          position: "fixed",
          top: popoverRect.top,
          left: popoverRect.left,
          width: popoverRect.width,
          zIndex: 200,
        }}
      >
        <ColorPicker
          className={cn(
            "relative flex h-auto min-h-0 w-full cursor-default flex-col gap-3 rounded-md border border-border bg-popover shadow-none select-none",
          )}
          color={pickerColor}
          onChange={handlePickerColorChange}
        >
          <ColorPicker.Saturation className="h-36 w-full rounded-md" />
          <div className="flex items-center gap-2 px-2 pb-2">
            <ColorPicker.EyeDropper
              className={cn(
                "shrink-0 rounded-md border border-input bg-transparent shadow-xs",
                "text-foreground hover:bg-muted/60",
              )}
              title={t("colorSwatchOpenPicker")}
            >
              <Pipette aria-hidden className="size-4" />
            </ColorPicker.EyeDropper>
            <ColorPicker.Hue className="h-3 min-w-0 flex-1 rounded-full" />
          </div>
        </ColorPicker>
      </div>
    ) : null;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center gap-2" ref={anchorRowRef}>
        <button
          aria-expanded={pickerOpen}
          aria-label={t("colorSwatchOpenPicker")}
          className={cn(
            "relative h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-md border border-input shadow-xs outline-none transition-opacity",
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
            "flex h-9 min-w-0 flex-1 items-stretch overflow-hidden rounded-md border border-input bg-transparent shadow-xs dark:bg-transparent",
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
        <div className="flex flex-col gap-1.5">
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

function rgbToHexDigits(r: number, g: number, b: number): string {
  return [r, g, b].map((channel) => channel.toString(16).padStart(2, "0").toUpperCase()).join("");
}
