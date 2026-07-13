"use client";

import { useCallback } from "react";

import { Input } from "@/shared/ui";

type TimezoneOffsetInputProps = {
  value: null | number;
  placeholder?: string;
  onChange: (timezone: number) => void;
};

export const TimezoneOffsetInput = ({ onChange, placeholder, value }: TimezoneOffsetInputProps) => {
  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onChange(Number(event.target.value)),
    [onChange],
  );

  return (
    <div className="flex h-9 min-w-0 items-stretch overflow-hidden rounded-xl border border-input bg-transparent dark:bg-input/30">
      <span className="flex shrink-0 items-center self-stretch pl-2.5 text-sm text-muted-foreground tabular-nums">
        UTC
      </span>
      <Input
        aria-label="Timezone UTC offset"
        className="h-full min-w-0 flex-1 border-0 bg-transparent px-1.5 py-0 shadow-none focus-visible:ring-0 dark:bg-transparent md:text-sm"
        hideNumberStepper
        inputMode="numeric"
        onChange={handleChange}
        placeholder={placeholder}
        type="number"
        value={value ?? ""}
      />
    </div>
  );
};
