"use client";

import { type ComponentProps, type ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

import { Slider } from "./shadcn/slider";

type SliderFieldProps = Omit<ComponentProps<typeof Slider>, "className"> & {
  label: ReactNode;
  className?: string;
  sliderClassName?: string;
  valueLabel?: ReactNode;
};

export const SliderField = ({ className, label, sliderClassName, valueLabel, ...sliderProps }: SliderFieldProps) => {
  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{label}</span>
        {valueLabel ? <span className="tabular-nums">{valueLabel}</span> : null}
      </div>
      <Slider className={cn("pt-1 pb-2", sliderClassName)} {...sliderProps} />
    </div>
  );
};
