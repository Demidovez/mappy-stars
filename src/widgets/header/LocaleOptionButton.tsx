"use client";

import { useCallback } from "react";

import { type Locale, LOCALE_NATIVE_NAMES } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";

type LocaleOptionButtonProps = {
  code: Locale;
  isSelected: boolean;
  onClose: () => void;
  onSelect: (code: Locale) => void;
};

export const LocaleOptionButton = ({ code, isSelected, onSelect, onClose }: LocaleOptionButtonProps) => {
  const handleClick = useCallback(() => {
    trackUmamiEvent("locale_change", { locale: code });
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
