"use client";

import { type ComponentProps, type ReactNode, useId } from "react";

import { cn } from "@/shared/lib/utils";

import { Slider } from "./shadcn/slider";

type SliderFieldProps = Omit<ComponentProps<typeof Slider>, "className"> & {
  label: ReactNode;
  className?: string;
  sliderClassName?: string;
  valueLabel?: ReactNode;
};

export const SliderField = ({ className, label, sliderClassName, valueLabel, ...sliderProps }: SliderFieldProps) => {
  const labelId = useId();

  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span id={labelId}>{label}</span>
        {valueLabel ? <span className="tabular-nums">{valueLabel}</span> : null}
      </div>
      {/* Associate the visible label with the slider thumb (WCAG 1.3.1/4.1.2);
          a caller-supplied aria-label/aria-labelledby in sliderProps overrides it. */}
      <Slider aria-labelledby={labelId} className={cn("pt-1 pb-2", sliderClassName)} {...sliderProps} />
    </div>
  );
};
