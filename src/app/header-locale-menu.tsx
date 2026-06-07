"use client";

import { ChevronDown, Languages } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { type Locale, LOCALE_NATIVE_NAMES, SUPPORTED_LOCALES, useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

type LocaleOptionButtonProps = {
  code: Locale;
  isSelected: boolean;
  onClose: () => void;
  onSelect: (code: Locale) => void;
};

const LocaleOptionButton = ({ code, isSelected, onSelect, onClose }: LocaleOptionButtonProps) => {
  const handleClick = useCallback(() => {
    onSelect(code);
    onClose();
  }, [code, onSelect, onClose]);

  return (
    <button
      aria-selected={isSelected}
      className={`flex w-full cursor-pointer px-4 py-2.5 text-left text-[17px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-150 ease-out ${
        isSelected ? "bg-[#f9e6d0]/90 font-medium" : "hover:bg-[#f9e6d0]/50"
      }`}
      onClick={handleClick}
      role="option"
      type="button"
    >
      {LOCALE_NATIVE_NAMES[code]}
    </button>
  );
};

type HeaderLocaleMenuProps = {
  /** `up`: open list above the trigger (e.g. bottom of a drawer). */
  listPlacement?: "down" | "up";
  /** `icon`: compact trigger for narrow headers (dropdown unchanged). */
  variant?: "default" | "icon";
};

/** Custom locale dropdown; uses global locale from LocaleProvider. */
export const HeaderLocaleMenu = ({ variant = "default", listPlacement = "down" }: HeaderLocaleMenuProps = {}) => {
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

  const handleToggle = useCallback(() => setOpen((o) => !o), []);
  const isIcon = variant === "icon";

  return (
    <div className={cn("relative inline-flex items-end", isIcon ? "translate-y-0" : "translate-y-[2px]")} ref={rootRef}>
      <button
        aria-controls={open ? `${listboxId}-listbox` : undefined}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`${t("localeSwitcherAriaLabel")}: ${selectedLabel}`}
        className={cn(
          "inline-flex cursor-pointer items-center text-[#00373e] transition-colors duration-200 ease-out focus-visible:outline-none",
          isIcon
            ? "size-11 shrink-0 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-[#00373e]/25"
            : `gap-0.5 border-b-2 pb-0.5 text-left text-[18px] font-normal leading-normal tracking-[0.5px] ${
                open ? "border-[#00373e]" : "border-transparent hover:border-[#00373e] focus-visible:border-[#00373e]"
              }`,
        )}
        id={`${listboxId}-trigger`}
        onClick={handleToggle}
        type="button"
      >
        {isIcon ? (
          <Languages aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
        ) : (
          <>
            <span>{selectedLabel}</span>
            <ChevronDown
              aria-hidden
              className={`size-4 shrink-0 text-[#00373e]/55 transition-transform duration-200 ${
                open ? "-rotate-180" : ""
              }`}
              strokeWidth={1.75}
            />
          </>
        )}
      </button>

      {open ? (
        <ul
          aria-labelledby={`${listboxId}-trigger`}
          className={cn(
            "absolute right-0 z-100 min-w-[168px] overflow-hidden rounded-[20px] border border-[#00373e]/12 bg-white py-1.5 shadow-[0_12px_40px_rgba(0,55,62,0.12)]",
            listPlacement === "up" ? "bottom-full mb-2" : "top-full mt-2",
          )}
          id={`${listboxId}-listbox`}
          role="listbox"
        >
          {SUPPORTED_LOCALES.map((code: Locale) => (
            <li className="list-none" key={code}>
              <LocaleOptionButton code={code} isSelected={code === locale} onClose={close} onSelect={setLocale} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
};
