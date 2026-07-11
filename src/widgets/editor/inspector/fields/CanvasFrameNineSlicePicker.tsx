"use client";

import { useCallback } from "react";

import { type FrameShapeId } from "@/shared/lib/frame-shape/catalog";
import { coerceFrameShapeSource, type FrameShapeSource } from "@/shared/lib/frame-shape/source";

import { Field } from "../ui/Field";

import { CanvasFrameBuiltinShapeSelect } from "./CanvasFrameBuiltinShapeSelect";

type CanvasFrameNineSlicePickerProps = {
  nineSlice: FrameShapeSource;
  onNineSliceChange: (nineSlice: FrameShapeSource) => void;
  onBlur?: () => void;
};

export const CanvasFrameNineSlicePicker = ({
  nineSlice,
  onBlur,
  onNineSliceChange,
}: CanvasFrameNineSlicePickerProps) => {
  const resolvedNineSlice = coerceFrameShapeSource(nineSlice);

  const handleSelectBuiltin = useCallback(
    (builtinId: FrameShapeId) => {
      onNineSliceChange({ builtinId });
      onBlur?.();
    },
    [onBlur, onNineSliceChange],
  );

  const selectedBuiltinId = resolvedNineSlice.builtinId;

  return (
    <Field label="Shape">
      <CanvasFrameBuiltinShapeSelect
        onBlur={onBlur}
        onSelect={handleSelectBuiltin}
        selectedBuiltinId={selectedBuiltinId}
      />
    </Field>
  );
};
