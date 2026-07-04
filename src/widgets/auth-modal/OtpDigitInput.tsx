"use client";

import { useCallback, useEffect, useRef } from "react";

import { cn } from "@/shared/lib";

const OTP_LENGTH = 6;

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

const OtpDigitBox = ({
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

type OtpDigitInputProps = {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
};

export const OtpDigitInput = ({ ariaLabel, onChange, onComplete, value }: OtpDigitInputProps) => {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const focusInput = useCallback((index: number) => {
    inputRefs.current[index]?.focus();
    inputRefs.current[index]?.select();
  }, []);

  useEffect(() => {
    focusInput(0);
  }, [focusInput]);

  const updateValue = useCallback(
    (next: string) => {
      onChange(next.replace(/\D/g, "").slice(0, OTP_LENGTH));
    },
    [onChange],
  );

  const handleChange = useCallback(
    (index: number, event: React.ChangeEvent<HTMLInputElement>) => {
      const digits = event.target.value.replace(/\D/g, "");

      // Cleared box (selected + deleted): drop this digit, keeping the value compact.
      if (!digits) {
        if (index < value.length) {
          updateValue(value.slice(0, index) + value.slice(index + 1));
        }

        return;
      }

      // More than one digit in a single change is an OS one-time-code autofill (or a
      // multi-char insert) landing in this box — spread it across the boxes from here,
      // like a paste, instead of keeping only the last digit.
      if (digits.length > 1) {
        const filled = (value.slice(0, index) + digits).slice(0, OTP_LENGTH);

        updateValue(filled);

        if (filled.length === OTP_LENGTH) {
          onComplete?.(filled);
        } else {
          focusInput(Math.min(filled.length, OTP_LENGTH - 1));
        }

        return;
      }

      // Single digit: write it at this box, but never past the end of the filled prefix,
      // so the compact value can't grow a gap (the gap is what previously desynced the
      // rendered digit from the focused box when typing into a non-adjacent cell).
      const writeIndex = Math.min(index, value.length);
      const nextValue = (value.slice(0, writeIndex) + digits + value.slice(writeIndex + 1)).slice(0, OTP_LENGTH);

      updateValue(nextValue);

      if (nextValue.length === OTP_LENGTH) {
        onComplete?.(nextValue);
      } else {
        focusInput(Math.min(writeIndex + 1, OTP_LENGTH - 1));
      }
    },
    [focusInput, onComplete, updateValue, value],
  );

  const handleFocus = useCallback(
    (index: number) => {
      // Keep the caret on the first empty box: an incomplete code has no digit past
      // value.length, so letting focus rest on a later box would desync typing.
      if (index > value.length) {
        focusInput(value.length);
      }
    },
    [focusInput, value.length],
  );

  const handleKeyDown = useCallback(
    (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== "Backspace") {
        return;
      }

      const currentDigit = value[index];

      if (currentDigit) {
        const chars = value.split("");

        chars[index] = "";
        updateValue(chars.join(""));

        return;
      }

      if (index > 0) {
        event.preventDefault();

        const chars = value.split("");

        chars[index - 1] = "";
        updateValue(chars.join(""));
        focusInput(index - 1);
      }
    },
    [focusInput, updateValue, value],
  );

  const handlePaste = useCallback(
    (event: React.ClipboardEvent<HTMLInputElement>) => {
      event.preventDefault();

      const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);

      if (!pasted) {
        return;
      }

      updateValue(pasted);
      focusInput(Math.min(pasted.length, OTP_LENGTH - 1));

      if (pasted.length === OTP_LENGTH) {
        onComplete?.(pasted);
      }
    },
    [focusInput, onComplete, updateValue],
  );

  const registerRef = useCallback((index: number, element: HTMLInputElement | null) => {
    inputRefs.current[index] = element;
  }, []);

  return (
    <div aria-label={ariaLabel} className="flex justify-center gap-2 sm:gap-2.5" role="group">
      {Array.from({ length: OTP_LENGTH }, (_, index) => (
        <OtpDigitBox
          ariaLabel={ariaLabel}
          index={index}
          key={index}
          onChange={handleChange}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          registerRef={registerRef}
          value={value[index] ?? ""}
        />
      ))}
    </div>
  );
};
