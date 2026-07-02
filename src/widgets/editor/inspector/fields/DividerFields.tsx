import { useCallback } from "react";

import {
  coerceDividerCustomShape,
  defaultDividerCustomShapeSource,
  dividerHeightForCustomShapeWidth,
} from "@/shared/lib/divider-shapes/custom-shape";
import { coerceDividerPattern, coerceDividerType } from "@/shared/lib/divider-type";
import { DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON } from "@/shared/lib/export-credit-pricing";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { ColorInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectField } from "../ui/SelectField";
import { dividerInspectorColorValue, dividerInspectorParseColorChange } from "../utils/divider-color";
import { DIVIDER_TYPE_OPTIONS } from "../utils/divider-type-options";

import { DividerCustomShapePicker } from "./DividerCustomShapePicker";
import { DividerPatternFields } from "./DividerPatternFields";

import type { DividerElement } from "@/entities/project";
import type { ApiUser } from "@/shared/api/types";
import type { DividerCustomShapeSource } from "@/shared/lib/divider-shapes/custom-shape";
import type { DividerPattern } from "@/shared/lib/divider-type";

type DividerFieldsProps = {
  element: DividerElement;
  user: ApiUser | null;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onElementChange: (elementId: string, patch: Partial<DividerElement>) => void;
};

export const DividerFields = ({ element, onConfigChange, onElementChange, user }: DividerFieldsProps) => {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();
  const dividerType = coerceDividerType(element.config.type);
  const pattern = coerceDividerPattern(element.config.pattern);
  const customShape = coerceDividerCustomShape(element.config.customShape);

  const handleBlur = useCallback(() => {
    trackUmamiEvent("divider_layer_edit");
  }, []);

  const handleTypeChange = useCallback(
    (value: string) => {
      const nextType = coerceDividerType(value);

      if (nextType === "custom-shape") {
        const nextCustomShape = defaultDividerCustomShapeSource();

        onConfigChange(element.id, {
          type: nextType,
          customShape: nextCustomShape,
        });
        onElementChange(element.id, {
          height: dividerHeightForCustomShapeWidth(element.width, nextCustomShape),
        });

        return;
      }

      onConfigChange(element.id, {
        type: nextType,
      });
    },
    [element.id, element.width, onConfigChange, onElementChange],
  );

  const handlePatternChange = useCallback(
    (patch: Partial<DividerPattern>) => {
      onConfigChange(element.id, {
        pattern: { ...pattern, ...patch },
      });
    },
    [element.id, onConfigChange, pattern],
  );

  const handleCustomShapeChange = useCallback(
    (nextCustomShape: DividerCustomShapeSource) => {
      onConfigChange(element.id, {
        customShape: nextCustomShape,
      });
      onElementChange(element.id, {
        height: dividerHeightForCustomShapeWidth(element.width, nextCustomShape),
      });
    },
    [element.id, element.width, onConfigChange, onElementChange],
  );

  const handleColorChange = useCallback(
    (next: string) => onConfigChange(element.id, dividerInspectorParseColorChange(next)),
    [element.id, onConfigChange],
  );

  const handleColorPickerDismiss = useCallback(() => {
    colorPickerSessionProps.onPickerDismiss?.();
    handleBlur();
  }, [colorPickerSessionProps, handleBlur]);

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("dividerType")}>
        <SelectField
          onBlur={handleBlur}
          onChange={handleTypeChange}
          options={DIVIDER_TYPE_OPTIONS.map((option) => ({
            creditAddon: option.value === "custom-shape" ? DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON : undefined,
            label: t(option.labelKey),
            value: option.value,
          }))}
          value={dividerType}
        />
      </Field>

      {dividerType === "custom-shape" ? (
        <DividerCustomShapePicker
          color={element.config.color}
          customShape={customShape}
          onBlur={handleBlur}
          onCustomShapeChange={handleCustomShapeChange}
          opacity={element.config.opacity}
          user={user}
        />
      ) : (
        <DividerPatternFields
          dividerType={dividerType}
          onBlur={handleBlur}
          onPatternChange={handlePatternChange}
          pattern={pattern}
        />
      )}

      <Field label={t("elementColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          onBlur={handleBlur}
          onChange={handleColorChange}
          onPickerDismiss={handleColorPickerDismiss}
          value={dividerInspectorColorValue(element.config.color, element.config.opacity)}
        />
      </Field>
    </div>
  );
};
