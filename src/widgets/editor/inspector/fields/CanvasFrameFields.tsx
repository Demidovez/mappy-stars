import { useCallback } from "react";

import {
  type CanvasFramePattern,
  coerceCanvasFrameBorderRadiusPercent,
  coerceCanvasFramePattern,
  coerceCanvasFrameType,
  isCanvasFrameNineSliceType,
} from "@/shared/lib/canvas-frame-type";
import { CANVAS_FRAME_NINE_SLICE_EXPORT_ADDON } from "@/shared/lib/export-credit-pricing";
import { defaultFrameShapeSource } from "@/shared/lib/frame-shape/source";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { CmBackedPosterPxInput, ColorInput, SliderField } from "@/shared/ui";

import { Field } from "../ui/Field";
import { SelectField } from "../ui/SelectField";
import { CanvasFrameTypeIcon } from "../ui/stroke-style-icons/CanvasFrameTypeIcon";
import { useInspectorColorPickerSession } from "../ui/useInspectorColorPickerSession";
import { CANVAS_FRAME_TYPE_OPTIONS } from "../utils/canvas-frame-type-options";
import { dividerInspectorColorValue, dividerInspectorParseColorChange } from "../utils/divider-color";

import { CanvasFrameNineSlicePicker } from "./CanvasFrameNineSlicePicker";
import { CanvasFramePatternFields } from "./CanvasFramePatternFields";

import type { CanvasFrameElement } from "@/entities/project";
import type { FrameShapeSource } from "@/shared/lib/frame-shape/source";
import type { KeyboardEvent } from "react";

type CanvasFrameFieldsProps = {
  element: CanvasFrameElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const CanvasFrameFields = ({ element, onConfigChange }: CanvasFrameFieldsProps) => {
  const colorPickerSessionProps = useInspectorColorPickerSession();
  const frameType = coerceCanvasFrameType(element.config.type);
  const pattern = coerceCanvasFramePattern(element.config.pattern);
  const nineSlice = element.config.nineSlice ?? defaultFrameShapeSource();
  const isNineSlice = isCanvasFrameNineSliceType(frameType);

  const handleBlur = useCallback(() => {
    trackUmamiEvent("canvas_frame_edit");
  }, []);

  const handleTypeChange = useCallback(
    (value: string) => {
      const nextType = coerceCanvasFrameType(value);

      if (isCanvasFrameNineSliceType(nextType)) {
        onConfigChange(element.id, {
          type: nextType,
          nineSlice: defaultFrameShapeSource(),
          borderRadius: 0,
        });

        return;
      }

      onConfigChange(element.id, {
        type: nextType,
      });
    },
    [element.id, onConfigChange],
  );

  const handlePatternChange = useCallback(
    (patch: Partial<CanvasFramePattern>) => {
      onConfigChange(element.id, {
        pattern: { ...pattern, ...patch },
      });
    },
    [element.id, onConfigChange, pattern],
  );

  const handleNineSliceChange = useCallback(
    (nextNineSlice: FrameShapeSource) => {
      onConfigChange(element.id, {
        type: "nine-slice",
        nineSlice: nextNineSlice,
        borderRadius: 0,
      });
    },
    [element.id, onConfigChange],
  );

  const handleColorChange = useCallback(
    (next: string) => onConfigChange(element.id, dividerInspectorParseColorChange(next)),
    [element.id, onConfigChange],
  );

  const handleColorPickerDismiss = useCallback(() => {
    colorPickerSessionProps.onPickerDismiss?.();
    handleBlur();
  }, [colorPickerSessionProps, handleBlur]);

  const handleStrokeWidthPxChange = useCallback(
    (nextPx: number) => onConfigChange(element.id, { strokeWidth: Math.max(1, nextPx) }),
    [onConfigChange, element.id],
  );

  const handleStrokeWidthKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) =>
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => element.config.strokeWidth,
        applyPx: (nextPx) => onConfigChange(element.id, { strokeWidth: Math.max(1, nextPx) }),
        minPx: 1,
      }),
    [onConfigChange, element.id, element.config.strokeWidth],
  );

  const handleInsetPxChange = useCallback(
    (nextPx: number) => onConfigChange(element.id, { inset: Math.max(0, nextPx) }),
    [onConfigChange, element.id],
  );

  const handleInsetKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) =>
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => element.config.inset,
        applyPx: (nextPx) => onConfigChange(element.id, { inset: Math.max(0, nextPx) }),
        minPx: 0,
      }),
    [onConfigChange, element.id, element.config.inset],
  );

  const handleBorderRadiusPercentChange = useCallback(
    (next: number[]) => {
      onConfigChange(element.id, {
        borderRadius: coerceCanvasFrameBorderRadiusPercent(next[0] ?? element.config.borderRadius),
        borderRadiusUnit: "percent",
      });
    },
    [element.config.borderRadius, element.id, onConfigChange],
  );

  const handleBorderRadiusPointerUp = useCallback(() => {
    handleBlur();
  }, [handleBlur]);

  const borderRadiusPercent = coerceCanvasFrameBorderRadiusPercent(element.config.borderRadius);

  const insetField = (
    <Field label="Inset (cm)">
      <CmBackedPosterPxInput
        onKeyDown={handleInsetKeyDown}
        onPxChange={handleInsetPxChange}
        px={element.config.inset}
      />
    </Field>
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label="Type">
        <SelectField
          onBlur={handleBlur}
          onChange={handleTypeChange}
          options={CANVAS_FRAME_TYPE_OPTIONS.map((option) => ({
            creditAddon: option.value === "nine-slice" ? CANVAS_FRAME_NINE_SLICE_EXPORT_ADDON : undefined,
            icon: <CanvasFrameTypeIcon type={option.value} />,
            label: option.labelKey,
            value: option.value,
          }))}
          value={frameType}
        />
      </Field>

      {isNineSlice ? (
        <CanvasFrameNineSlicePicker
          nineSlice={nineSlice}
          onBlur={handleBlur}
          onNineSliceChange={handleNineSliceChange}
        />
      ) : (
        <CanvasFramePatternFields
          frameType={frameType}
          onBlur={handleBlur}
          onPatternChange={handlePatternChange}
          pattern={pattern}
        />
      )}

      <Field label="Color">
        <ColorInput
          {...colorPickerSessionProps}
          onBlur={handleBlur}
          onChange={handleColorChange}
          onPickerDismiss={handleColorPickerDismiss}
          value={dividerInspectorColorValue(element.config.color, element.config.opacity)}
        />
      </Field>

      {isNineSlice ? (
        insetField
      ) : (
        <div className="grid grid-cols-2 gap-4">
          <Field label="Stroke width (cm)">
            <CmBackedPosterPxInput
              onKeyDown={handleStrokeWidthKeyDown}
              onPxChange={handleStrokeWidthPxChange}
              px={element.config.strokeWidth}
            />
          </Field>

          {insetField}
        </div>
      )}

      {!isNineSlice ? (
        <SliderField
          aria-label="Corner roundness"
          label="Corner roundness"
          max={100}
          min={0}
          onPointerUp={handleBorderRadiusPointerUp}
          onValueChange={handleBorderRadiusPercentChange}
          step={1}
          value={[borderRadiusPercent]}
          valueLabel={`${borderRadiusPercent}%`}
        />
      ) : null}
    </div>
  );
};
