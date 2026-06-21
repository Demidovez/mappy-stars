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
  onKeyDown: (index: number, event: React.KeyboardEvent<HTMLInputElement>) => void;
  onPaste: (event: React.ClipboardEvent<HTMLInputElement>) => void;
  registerRef: (index: number, element: HTMLInputElement | null) => void;
};

const OtpDigitBox = ({ ariaLabel, index, onChange, onKeyDown, onPaste, registerRef, value }: OtpDigitBoxProps) => {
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

  const setRef = useCallback(
    (element: HTMLInputElement | null) => {
      registerRef(index, element);
    },
    [index, registerRef],
  );

  return (
    <input
      aria-label={`${ariaLabel} ${index + 1}`}
      autoComplete={index === 0 ? "one-time-code" : "off"}
      className={cn(otpBoxClass)}
      inputMode="numeric"
      maxLength={1}
      onChange={handleChange}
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
      const digit = event.target.value.replace(/\D/g, "").slice(-1);

      if (!digit) {
        const chars = value.padEnd(OTP_LENGTH, " ").split("");

        chars[index] = " ";
        updateValue(chars.join("").trimEnd());

        return;
      }

      const chars = value.padEnd(OTP_LENGTH, " ").split("");

      chars[index] = digit;

      const nextValue = chars.join("").trimEnd();

      updateValue(nextValue);

      const normalizedNextValue = nextValue.replace(/\D/g, "");

      if (normalizedNextValue.length === OTP_LENGTH) {
        onComplete?.(normalizedNextValue);
      } else if (index < OTP_LENGTH - 1) {
        focusInput(index + 1);
      }
    },
    [focusInput, onComplete, updateValue, value],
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
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          registerRef={registerRef}
          value={value[index] ?? ""}
        />
      ))}
    </div>
  );
};
