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
import { CmBackedPosterPxInput, ColorInput, SliderField } from "@/shared/ui";

import { Field } from "../ui/Field";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { CanvasFrameTypeIcon } from "../ui/stroke-style-icons/CanvasFrameTypeIcon";
import { useInspectorColorPickerSession } from "../ui/useInspectorColorPickerSession";
import { CANVAS_FRAME_TYPE_OPTIONS } from "../utils/canvas-frame-type-options";
import { dividerInspectorColorValue, dividerInspectorParseColorChange } from "../utils/divider-color";
import { pickUniform } from "../utils/pick-uniform";

import { CanvasFrameNineSlicePicker } from "./CanvasFrameNineSlicePicker";
import { CanvasFramePatternFields } from "./CanvasFramePatternFields";

import type { CanvasFrameElement } from "@/entities/project";
import type { FrameShapeSource } from "@/shared/lib/frame-shape/source";
import type { KeyboardEvent } from "react";

type CanvasFrameFieldsMultiProps = {
  elements: CanvasFrameElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const CanvasFrameFieldsMulti = ({ elements, onConfigChange }: CanvasFrameFieldsMultiProps) => {
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const patchAll = useCallback(
    (patch: Record<string, unknown>) => {
      for (const element of elements) {
        onConfigChange(element.id, patch);
      }
    },
    [onConfigChange, elements],
  );

  const colorU = pickUniform(elements, (e) => e.config.color);
  const opacityU = pickUniform(elements, (e) => e.config.opacity);
  const frameTypeU = pickUniform(elements, (e) => coerceCanvasFrameType(e.config.type));
  const strokeU = pickUniform(elements, (e) => e.config.strokeWidth);
  const insetU = pickUniform(elements, (e) => e.config.inset);
  const radiusU = pickUniform(elements, (e) => e.config.borderRadius);
  const first = elements[0];
  const frameType = coerceCanvasFrameType(first?.config.type);
  const pattern = coerceCanvasFramePattern(first?.config.pattern);
  const nineSlice = first?.config.nineSlice ?? defaultFrameShapeSource();
  const isNineSlice = isCanvasFrameNineSliceType(frameType);

  const mergedColorValue = dividerInspectorColorValue(
    colorU ?? first?.config.color ?? "#000000",
    opacityU ?? first?.config.opacity ?? 100,
  );

  const handleTypeChange = useCallback(
    (value: string) => {
      const nextType = coerceCanvasFrameType(value);

      if (isCanvasFrameNineSliceType(nextType)) {
        patchAll({
          type: nextType,
          nineSlice: defaultFrameShapeSource(),
          borderRadius: 0,
        });

        return;
      }

      patchAll({ type: nextType });
    },
    [patchAll],
  );

  const handlePatternChange = useCallback(
    (patch: Partial<CanvasFramePattern>) => {
      patchAll({
        pattern: { ...pattern, ...patch },
      });
    },
    [patchAll, pattern],
  );

  const handleNineSliceChange = useCallback(
    (nextNineSlice: FrameShapeSource) => {
      patchAll({
        type: "nine-slice",
        nineSlice: nextNineSlice,
        borderRadius: 0,
      });
    },
    [patchAll],
  );

  const handleColorChange = useCallback((next: string) => patchAll(dividerInspectorParseColorChange(next)), [patchAll]);

  const handleStrokeWidthPxChange = useCallback(
    (nextPx: number) => patchAll({ strokeWidth: Math.max(1, nextPx) }),
    [patchAll],
  );

  const handleStrokeWidthKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (strokeU === null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => strokeU,
        applyPx: (nextPx) => patchAll({ strokeWidth: Math.max(1, nextPx) }),
        minPx: 1,
      });
    },
    [patchAll, strokeU],
  );

  const handleInsetPxChange = useCallback((nextPx: number) => patchAll({ inset: Math.max(0, nextPx) }), [patchAll]);

  const handleInsetKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (insetU === null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => insetU,
        applyPx: (nextPx) => patchAll({ inset: Math.max(0, nextPx) }),
        minPx: 0,
      });
    },
    [patchAll, insetU],
  );

  const handleBorderRadiusPercentChange = useCallback(
    (next: number[]) => {
      patchAll({
        borderRadius: coerceCanvasFrameBorderRadiusPercent(next[0] ?? radiusU ?? 0),
        borderRadiusUnit: "percent",
      });
    },
    [patchAll, radiusU],
  );

  const insetField = (
    <Field label="Inset (cm)">
      <CmBackedPosterPxInput
        mixedPlaceholder={insetU === null ? "Various" : undefined}
        onKeyDown={handleInsetKeyDown}
        onPxChange={handleInsetPxChange}
        px={insetU}
      />
    </Field>
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label="Type">
        <SelectFieldMixed
          mixedLabel="Various"
          onChange={handleTypeChange}
          options={CANVAS_FRAME_TYPE_OPTIONS.map((option) => ({
            creditAddon: option.value === "nine-slice" ? CANVAS_FRAME_NINE_SLICE_EXPORT_ADDON : undefined,
            icon: <CanvasFrameTypeIcon type={option.value} />,
            label: option.labelKey,
            value: option.value,
          }))}
          value={frameTypeU}
        />
      </Field>

      {isNineSlice && frameTypeU !== null ? (
        <CanvasFrameNineSlicePicker nineSlice={nineSlice} onNineSliceChange={handleNineSliceChange} />
      ) : frameTypeU !== null ? (
        <CanvasFramePatternFields frameType={frameType} onPatternChange={handlePatternChange} pattern={pattern} />
      ) : null}

      <Field label="Frame color">
        <ColorInput {...colorPickerSessionProps} onChange={handleColorChange} value={mergedColorValue} />
      </Field>

      {isNineSlice ? (
        insetField
      ) : (
        <div className="grid grid-cols-2 gap-4">
          <Field label="Stroke width (cm)">
            <CmBackedPosterPxInput
              mixedPlaceholder={strokeU === null ? "Various" : undefined}
              onKeyDown={handleStrokeWidthKeyDown}
              onPxChange={handleStrokeWidthPxChange}
              px={strokeU}
            />
          </Field>

          {insetField}
        </div>
      )}

      {!isNineSlice ? (
        radiusU === null ? (
          <p className="text-sm text-muted-foreground">Various</p>
        ) : (
          <SliderField
            aria-label="Corner roundness"
            label="Corner roundness"
            max={100}
            min={0}
            onValueChange={handleBorderRadiusPercentChange}
            step={1}
            value={[coerceCanvasFrameBorderRadiusPercent(radiusU)]}
            valueLabel={`${coerceCanvasFrameBorderRadiusPercent(radiusU)}%`}
          />
        )
      ) : null}
    </div>
  );
};
