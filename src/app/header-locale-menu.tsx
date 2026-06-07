"use client";

import { ChevronDown, Languages } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import {
  LOCALE_NATIVE_NAMES,
  SUPPORTED_LOCALES,
  type Locale,
  useLocale,
} from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

/** Custom locale dropdown; uses global locale from LocaleProvider. */
export function HeaderLocaleMenu({
  variant = "default",
  listPlacement = "down",
}: {
  /** `icon`: compact trigger for narrow headers (dropdown unchanged). */
  variant?: "default" | "icon";
  /** `up`: open list above the trigger (e.g. bottom of a drawer). */
  listPlacement?: "down" | "up";
} = {}) {
  const { locale, setLocale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const selectedLabel = LOCALE_NATIVE_NAMES[locale];
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent | PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const isIcon = variant === "icon";

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative inline-flex items-end",
        isIcon ? "translate-y-0" : "translate-y-[2px]",
      )}
    >
      <button
        type="button"
        id={`${listboxId}-trigger`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${listboxId}-listbox` : undefined}
        aria-label={`${t("localeSwitcherAriaLabel")}: ${selectedLabel}`}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex cursor-pointer items-center text-[#00373e] transition-colors duration-200 ease-out focus-visible:outline-none",
          isIcon
            ? "size-11 shrink-0 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-[#00373e]/25"
            : `gap-0.5 border-b-2 pb-0.5 text-left text-[18px] font-normal leading-normal tracking-[0.5px] ${
                open
                  ? "border-[#00373e]"
                  : "border-transparent hover:border-[#00373e] focus-visible:border-[#00373e]"
              }`,
        )}
      >
        {isIcon ? (
          <Languages
            className="size-5 shrink-0"
            strokeWidth={1.75}
            aria-hidden
          />
        ) : (
          <>
            <span>{selectedLabel}</span>
            <ChevronDown
              className={`size-4 shrink-0 text-[#00373e]/55 transition-transform duration-200 ${
                open ? "-rotate-180" : ""
              }`}
              strokeWidth={1.75}
              aria-hidden
            />
          </>
        )}
      </button>

      {open ? (
        <ul
          id={`${listboxId}-listbox`}
          role="listbox"
          aria-labelledby={`${listboxId}-trigger`}
          className={cn(
            "absolute right-0 z-[100] min-w-[168px] overflow-hidden rounded-[20px] border border-[#00373e]/12 bg-white py-1.5 shadow-[0_12px_40px_rgba(0,55,62,0.12)]",
            listPlacement === "up" ? "bottom-full mb-2" : "top-full mt-2",
          )}
        >
          {SUPPORTED_LOCALES.map((code: Locale) => {
            const isSelected = code === locale;

            return (
              <li key={code} className="list-none">
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setLocale(code);
                    close();
                  }}
                  className={`flex w-full cursor-pointer px-4 py-2.5 text-left text-[17px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-150 ease-out ${
                    isSelected
                      ? "bg-[#f9e6d0]/90 font-medium"
                      : "hover:bg-[#f9e6d0]/50"
                  }`}
                >
                  {LOCALE_NATIVE_NAMES[code]}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
