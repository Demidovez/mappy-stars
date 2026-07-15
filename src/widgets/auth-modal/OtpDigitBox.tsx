"use client";

import { useCallback } from "react";

import { cn } from "@/shared/lib";

const otpBoxClass =
  "h-11 w-11 shrink-0 rounded-[16px] border border-[#00373e]/18 bg-white/90 p-0 text-center text-[22px] font-semibold tabular-nums text-[#00373e] shadow-none focus-visible:border-[#00373e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00373e]/20 sm:h-[52px] sm:w-[52px] sm:text-[24px]";

type OtpDigitBoxProps = {
  ariaLabel: string;
  index: number;
  value: string;
  onChange: (index: number, event: React.ChangeEvent<HTMLInputElement>) => void;
  onFocus: (index: number) => void;
  onKeyDown: (index: number, event: React.KeyboardEvent<HTMLInputElement>) => void;
  onPaste: (event: React.ClipboardEvent<HTMLInputElement>) => void;
  registerRef: (index: number, element: HTMLInputElement | null) => void;
};

export const OtpDigitBox = ({
  ariaLabel,
  index,
  onChange,
  onFocus,
  onKeyDown,
  onPaste,
  registerRef,
  value,
}: OtpDigitBoxProps) => {
  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      onChange(index, event);
    },
    [index, onChange],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      onKeyDown(index, event);
    },
    [index, onKeyDown],
  );

  const handleFocus = useCallback(() => {
    onFocus(index);
  }, [index, onFocus]);

  const setRef = useCallback(
    (element: HTMLInputElement | null) => {
      registerRef(index, element);
    },
    [index, registerRef],
  );

  return (
    <input
      aria-label={`${ariaLabel} ${index + 1}`}
      // one-time-code lets the OS offer the SMS/email code. It's set on the first box
      // only; the code arrives as one multi-digit change there and handleChange spreads
      // it across the boxes. No maxLength: the box must be able to receive the full
      // autofilled string — the controlled value still renders a single digit per box.
      autoComplete={index === 0 ? "one-time-code" : "off"}
      className={cn(otpBoxClass)}
      inputMode="numeric"
      onChange={handleChange}
      onFocus={handleFocus}
      onKeyDown={handleKeyDown}
      onPaste={onPaste}
      ref={setRef}
      type="text"
      value={value}
    />
  );
};
