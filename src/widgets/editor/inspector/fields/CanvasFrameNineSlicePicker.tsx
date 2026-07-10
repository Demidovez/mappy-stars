"use client";

import { useCallback } from "react";

import { type FrameBuiltinShapeId, isFrameBuiltinShapeId } from "@/shared/lib/frame-nine-slice/catalog";
import { coerceFrameNineSliceSource, type FrameNineSliceSource } from "@/shared/lib/frame-nine-slice/source";

import { Field } from "../ui/Field";

import { CanvasFrameBuiltinShapeSelect } from "./CanvasFrameBuiltinShapeSelect";

type CanvasFrameNineSlicePickerProps = {
  nineSlice: FrameNineSliceSource;
  onNineSliceChange: (nineSlice: FrameNineSliceSource) => void;
  onBlur?: () => void;
};

export const CanvasFrameNineSlicePicker = ({
  nineSlice,
  onBlur,
  onNineSliceChange,
}: CanvasFrameNineSlicePickerProps) => {
  const resolvedNineSlice = coerceFrameNineSliceSource(nineSlice);

  const handleSelectBuiltin = useCallback(
    (builtinId: FrameBuiltinShapeId) => {
      onNineSliceChange({ kind: "builtin", builtinId });
      onBlur?.();
    },
    [onBlur, onNineSliceChange],
  );

  const selectedBuiltinId =
    resolvedNineSlice.kind === "builtin" && isFrameBuiltinShapeId(resolvedNineSlice.builtinId)
      ? resolvedNineSlice.builtinId
      : null;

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
