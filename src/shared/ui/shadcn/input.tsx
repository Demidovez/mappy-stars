"use client";

import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import * as React from "react";

import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

type InputProps = React.ComponentProps<"input"> & {
  hideNumberStepper?: boolean;
  /** Return true when the step was handled (skips native stepUp/stepDown). */
  onNumberStep?: (direction: "down" | "up") => boolean | void;
};

const inputBaseClass =
  "h-9 w-full min-w-0 rounded-xl border border-input bg-transparent px-2.5 py-1 text-base transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";

const numberInputChromeClass =
  "appearance-none [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

function Input({ className, type, lang, hideNumberStepper, onNumberStep, disabled, readOnly, ...props }: InputProps) {
  const { t } = useLocale();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const numberLikeType = type === "number" || type === "range";
  const showStepper = type === "number" && !hideNumberStepper;

  const handleStep = React.useCallback(
    (direction: "down" | "up") => {
      const input = inputRef.current;

      if (!input || disabled || readOnly) {
        return;
      }

      if (onNumberStep?.(direction) === true) {
        return;
      }

      if (direction === "up") {
        input.stepUp();
      } else {
        input.stepDown();
      }
    },
    [disabled, onNumberStep, readOnly],
  );

  const inputElement = (
    <input
      ref={inputRef}
      type={type}
      lang={lang ?? (numberLikeType ? "en" : undefined)}
      data-slot="input"
      className={cn(
        inputBaseClass,
        numberLikeType && numberInputChromeClass,
        showStepper && "pr-2.5 group-hover/input-number:pr-7 group-focus-within/input-number:pr-7",
        className,
      )}
      disabled={disabled}
      readOnly={readOnly}
      {...props}
    />
  );

  if (!showStepper) {
    return inputElement;
  }

  const stepperVisibilityClass =
    "pointer-events-none opacity-0 transition-opacity group-hover/input-number:pointer-events-auto group-hover/input-number:opacity-100 group-focus-within/input-number:pointer-events-auto group-focus-within/input-number:opacity-100";

  return (
    <div className="group/input-number relative w-full min-w-0" data-slot="input-number">
      {inputElement}

      <div
        className={cn(
          "absolute inset-y-0 right-0.5 flex w-5 flex-col justify-center",
          stepperVisibilityClass,
          disabled && "pointer-events-none opacity-0",
        )}
      >
        <button
          aria-label={t("numberInputIncrease")}
          className="flex h-3 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
          disabled={(disabled ?? false) || (readOnly ?? false)}
          onClick={() => handleStep("up")}
          tabIndex={-1}
          type="button"
        >
          <ChevronUpIcon aria-hidden className="size-3" />
        </button>

        <button
          aria-label={t("numberInputDecrease")}
          className="flex h-3 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
          disabled={(disabled ?? false) || (readOnly ?? false)}
          onClick={() => handleStep("down")}
          tabIndex={-1}
          type="button"
        >
          <ChevronDownIcon aria-hidden className="size-3" />
        </button>
      </div>
    </div>
  );
}

export { Input };
export type { InputProps };
