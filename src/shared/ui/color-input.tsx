"use client";

import { useMemo, useRef, useState } from "react";

import { formatHexColor, parseHexColor } from "../lib/color";
import { useLocale } from "../lib/i18n";
import { cn } from "../lib/utils";

import { Input } from "./shadcn/input";
import { Slider } from "./shadcn/slider";

const FALLBACK = { r: 0, g: 0, b: 0, a: 1 };

export interface ColorInputProps {
  value: string;
  onChange: (next: string) => void;
  className?: string;
  disabled?: boolean;
}

export function ColorInput({
  value,
  onChange,
  className,
  disabled,
}: ColorInputProps) {
  const { t } = useLocale();
  const colorPickerRef = useRef<HTMLInputElement>(null);
  const parsed = useMemo(() => parseHexColor(value) ?? FALLBACK, [value]);

  const [hexFocus, setHexFocus] = useState(false);
  const [hexDraft, setHexDraft] = useState("");

  const hexDisplay = hexFocus
    ? hexDraft
    : rgbToHexDigits(parsed.r, parsed.g, parsed.b);

  const opacityPercent = Math.round(parsed.a * 100);
  const rgbaCss = `rgba(${parsed.r},${parsed.g},${parsed.b},${parsed.a})`;

  const commitHex = (digits: string) => {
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
    onChange(formatHexColor(r, g, b, parsed.a));
  };

  const handleHexBlur = () => {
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
  };

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center gap-2">
        <input
          ref={colorPickerRef}
          type="color"
          tabIndex={-1}
          className="sr-only"
          aria-hidden
          value={`#${rgbToHexDigits(parsed.r, parsed.g, parsed.b)}`}
          onChange={(event) => {
            const picked = parseHexColor(event.target.value);
            if (picked) {
              onChange(formatHexColor(picked.r, picked.g, picked.b, parsed.a));
            }
          }}
        />
        <button
          type="button"
          disabled={disabled}
          aria-label={t("colorSwatchOpenPicker")}
          className={cn(
            "relative h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-md border border-input shadow-xs outline-none transition-opacity",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            "disabled:pointer-events-none disabled:opacity-50",
          )}
          onClick={() => colorPickerRef.current?.click()}
        >
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "repeating-conic-gradient(hsl(var(--muted)) 0% 25%, hsl(var(--background)) 0% 50%)",
              backgroundSize: "8px 8px",
            }}
          />
          <div
            className="absolute inset-0"
            style={{ backgroundColor: rgbaCss }}
          />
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
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            disabled={disabled}
            maxLength={6}
            className="h-full min-w-0 flex-1 border-0 bg-transparent px-1.5 py-0 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent md:text-sm"
            value={hexDisplay}
            onFocus={() => {
              setHexFocus(true);
              setHexDraft(rgbToHexDigits(parsed.r, parsed.g, parsed.b));
            }}
            onChange={(e) => {
              const next = e.target.value
                .toUpperCase()
                .replace(/[^0-9A-F]/g, "")
                .slice(0, 6);
              setHexDraft(next);
              if (next.length === 6) {
                commitHex(next);
              }
            }}
            onBlur={handleHexBlur}
            aria-label={t("colorHexInputAria")}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{t("colorOpacityPercent")}</span>
          <span className="tabular-nums">{opacityPercent}%</span>
        </div>
        <Slider
          disabled={disabled}
          min={0}
          max={100}
          step={1}
          value={[opacityPercent]}
          onValueChange={(values) => {
            const next = values[0];
            if (typeof next !== "number") {
              return;
            }
            onChange(formatHexColor(parsed.r, parsed.g, parsed.b, next / 100));
          }}
          aria-label={t("colorOpacityPercent")}
        />
      </div>
    </div>
  );
}

function rgbToHexDigits(r: number, g: number, b: number): string {
  return [r, g, b]
    .map((channel) => channel.toString(16).padStart(2, "0").toUpperCase())
    .join("");
}
