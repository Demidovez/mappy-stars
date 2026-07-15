"use client";

import { useCallback, useEffect, useRef } from "react";

import { OtpDigitBox } from "./OtpDigitBox";

const OTP_LENGTH = 6;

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
