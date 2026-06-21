"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import { type Locale, LOCALE_NATIVE_NAMES, SUPPORTED_LOCALES, useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

import { LocaleMenuTriggerContent, type LocaleMenuVariant } from "./LocaleMenuTriggerContent";
import { LocaleOptionButton } from "./LocaleOptionButton";
import { MARKETING_DROPDOWN_LIST_CLASS } from "./marketing-dropdown-styles";

type HeaderLocaleMenuProps = {
  /** `up`: open list above the trigger (e.g. bottom of a drawer). */
  listPlacement?: "down" | "up";
  /** Override dropdown horizontal alignment (defaults: footer → left, others → right). */
  menuAlign?: "left" | "right";
  /** `icon`: compact trigger for narrow headers (dropdown unchanged). */
  variant?: LocaleMenuVariant;
};

function localeMenuRootClassName(variant: LocaleMenuVariant) {
  if (variant === "icon" || variant === "footer") {
    return "translate-y-0";
  }

  return "translate-y-[2px]";
}

function localeMenuTriggerClassName(variant: LocaleMenuVariant, open: boolean) {
  const base =
    "inline-flex cursor-pointer items-center text-[#00373e] transition-colors duration-200 ease-out focus-visible:outline-none";

  if (variant === "icon") {
    return cn(
      base,
      "size-11 shrink-0 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-[#00373e]/25",
    );
  }

  if (variant === "footer") {
    return cn(base, "gap-2 rounded-sm text-lg tracking-[0.5px] focus-visible:ring-2 focus-visible:ring-[#00373e]/25");
  }

  return cn(
    base,
    "gap-0.5 border-b-2 pb-0.5 text-left text-[18px] font-normal leading-normal tracking-[0.5px]",
    open ? "border-[#00373e]" : "border-transparent hover:border-[#00373e] focus-visible:border-[#00373e]",
  );
}

/** Custom locale dropdown; uses global locale from LocaleProvider. */
export const HeaderLocaleMenu = ({ variant = "default", listPlacement, menuAlign }: HeaderLocaleMenuProps = {}) => {
  const { locale, setLocale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const selectedLabel = LOCALE_NATIVE_NAMES[locale];
  const close = useCallback(() => setOpen(false), []);
  const isFooter = variant === "footer";
  const menuPlacement = listPlacement ?? (isFooter ? "up" : "down");
  const resolvedMenuAlign = menuAlign ?? (isFooter ? "left" : "right");

  useEffect(() => {
    if (!open) {
      return;
    }

    const onPointerDown = (e: MouseEvent | PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        close();
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const handleToggle = useCallback(() => setOpen((o) => !o), []);

  return (
    <div className={cn("relative inline-flex items-end", localeMenuRootClassName(variant))} ref={rootRef}>
      <button
        aria-controls={open ? `${listboxId}-listbox` : undefined}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`${t("localeSwitcherAriaLabel")}: ${selectedLabel}`}
        className={localeMenuTriggerClassName(variant, open)}
        id={`${listboxId}-trigger`}
        onClick={handleToggle}
        type="button"
      >
        <LocaleMenuTriggerContent open={open} selectedLabel={selectedLabel} variant={variant} />
      </button>

      {open ? (
        <ul
          aria-labelledby={`${listboxId}-trigger`}
          className={cn(
            MARKETING_DROPDOWN_LIST_CLASS,
            "absolute z-100 min-w-[168px]",
            resolvedMenuAlign === "left" ? "left-0" : "right-0",
            menuPlacement === "up" ? "bottom-full mb-2" : "top-full mt-2",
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
