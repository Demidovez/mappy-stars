"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { type Locale, LOCALE_NATIVE_NAMES, SUPPORTED_LOCALES, useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

import { APP_DROPDOWN_LIST_CLASS } from "./app-dropdown-styles";
import { LocaleMenuTriggerContent, type LocaleMenuVariant } from "./LocaleMenuTriggerContent";
import { type LocaleDropdownVariant, LocaleOptionButton } from "./LocaleOptionButton";
import { MARKETING_DROPDOWN_LIST_CLASS } from "./marketing-dropdown-styles";

type HeaderLocaleMenuProps = {
  /** App dropdown follows workspace theme tokens; marketing stays light on the home page. */
  dropdownVariant?: LocaleDropdownVariant;
  /** `up`: open list above the trigger (e.g. bottom of a drawer). `right`: beside the trigger (e.g. narrow side rail). */
  listPlacement?: "down" | "right" | "up";
  /** Override dropdown horizontal alignment (defaults: footer → left, others → right). */
  menuAlign?: "left" | "right";
  triggerClassName?: string;
  /** `icon`: compact trigger for narrow headers (dropdown unchanged). */
  variant?: LocaleMenuVariant;
};

type PortaledListPosition = {
  left: number;
  top: number;
  transform?: string;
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

export function computePortaledListPosition(
  triggerRect: DOMRect,
  menuPlacement: "down" | "right" | "up",
  menuAlign: "left" | "right",
): PortaledListPosition {
  const gap = 8;

  if (menuPlacement === "right") {
    return {
      top: triggerRect.top + triggerRect.height / 2,
      left: triggerRect.right + gap,
      transform: "translateY(-50%)",
    };
  }

  if (menuPlacement === "up") {
    if (menuAlign === "right") {
      return {
        top: triggerRect.top - gap,
        left: triggerRect.right,
        transform: "translate(-100%, -100%)",
      };
    }

    return {
      top: triggerRect.top - gap,
      left: triggerRect.left,
      transform: "translateY(-100%)",
    };
  }

  if (menuAlign === "right") {
    return {
      top: triggerRect.bottom + gap,
      left: triggerRect.right,
      transform: "translateX(-100%)",
    };
  }

  return {
    top: triggerRect.bottom + gap,
    left: triggerRect.left,
  };
}

/** Custom locale dropdown; uses global locale from LocaleProvider. */
export const HeaderLocaleMenu = ({
  variant = "default",
  dropdownVariant = "marketing",
  listPlacement,
  menuAlign,
  triggerClassName,
}: HeaderLocaleMenuProps = {}) => {
  const { locale, setLocale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const [listPosition, setListPosition] = useState<null | PortaledListPosition>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listboxId = useId();
  const selectedLabel = LOCALE_NATIVE_NAMES[locale];
  const close = useCallback(() => setOpen(false), []);
  const isFooter = variant === "footer";
  const menuPlacement = listPlacement ?? (isFooter ? "up" : "down");
  const resolvedMenuAlign = menuAlign ?? (isFooter ? "left" : "right");

  const updateListPosition = useCallback(() => {
    const trigger = triggerRef.current;

    if (!trigger) {
      return;
    }

    setListPosition(computePortaledListPosition(trigger.getBoundingClientRect(), menuPlacement, resolvedMenuAlign));
  }, [menuPlacement, resolvedMenuAlign]);

  useLayoutEffect(() => {
    if (!open) {
      return;
    }

    updateListPosition();

    window.addEventListener("resize", updateListPosition);
    window.addEventListener("scroll", updateListPosition, true);

    return () => {
      window.removeEventListener("resize", updateListPosition);
      window.removeEventListener("scroll", updateListPosition, true);
    };
  }, [open, updateListPosition]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onPointerDown = (e: MouseEvent | PointerEvent) => {
      const target = e.target as Node;

      if (triggerRef.current?.contains(target) || listRef.current?.contains(target)) {
        return;
      }

      close();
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

  const handleToggle = useCallback(() => setOpen((value) => !value), []);
  const listClassName = dropdownVariant === "app" ? APP_DROPDOWN_LIST_CLASS : MARKETING_DROPDOWN_LIST_CLASS;

  const listbox =
    open && listPosition ? (
      <ul
        aria-labelledby={`${listboxId}-trigger`}
        className={cn(listClassName, "fixed z-100 min-w-[168px]")}
        id={`${listboxId}-listbox`}
        ref={listRef}
        role="listbox"
        style={{
          left: listPosition.left,
          top: listPosition.top,
          transform: listPosition.transform,
        }}
      >
        {SUPPORTED_LOCALES.map((code: Locale) => (
          <li className="list-none" key={code}>
            <LocaleOptionButton
              code={code}
              dropdownVariant={dropdownVariant}
              isSelected={code === locale}
              onClose={close}
              onSelect={setLocale}
            />
          </li>
        ))}
      </ul>
    ) : null;

  return (
    <div className={cn("relative inline-flex items-end", localeMenuRootClassName(variant))}>
      <button
        aria-controls={open ? `${listboxId}-listbox` : undefined}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`${t("localeSwitcherAriaLabel")}: ${selectedLabel}`}
        className={cn(localeMenuTriggerClassName(variant, open), triggerClassName)}
        id={`${listboxId}-trigger`}
        onClick={handleToggle}
        ref={triggerRef}
        type="button"
      >
        <LocaleMenuTriggerContent open={open} selectedLabel={selectedLabel} variant={variant} />
      </button>

      {typeof document !== "undefined" && listbox ? createPortal(listbox, document.body) : null}
    </div>
  );
};
