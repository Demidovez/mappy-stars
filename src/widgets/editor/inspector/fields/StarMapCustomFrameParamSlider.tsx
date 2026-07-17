"use client";

import { useCallback } from "react";

import { CanvasFramePatternSlider } from "./CanvasFramePatternSlider";

import type {
  StarMapCustomFrameParamDef,
  StarMapCustomFrameParamKey,
} from "@/shared/lib/star-map-frame/custom-frame-params";

type StarMapCustomFrameParamSliderProps = {
  def: StarMapCustomFrameParamDef;
  value: number;
  onBlur: () => void;
  onChange: (key: StarMapCustomFrameParamKey, value: number) => void;
};

/** Binds a catalog param def to {@link CanvasFramePatternSlider} without inline JSX handlers. */
export const StarMapCustomFrameParamSlider = ({ def, onBlur, onChange, value }: StarMapCustomFrameParamSliderProps) => {
  const handleChange = useCallback(
    (next: number) => {
      onChange(def.key, next);
    },
    [def.key, onChange],
  );

  return (
    <CanvasFramePatternSlider
      label={def.label}
      max={def.max}
      min={def.min}
      onBlur={onBlur}
      onChange={handleChange}
      value={value}
      valueLabel={`${value}%`}
    />
  );
};
