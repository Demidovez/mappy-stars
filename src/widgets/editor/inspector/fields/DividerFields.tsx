import { useCallback } from "react";

import { coerceDividerLineStyle, coerceDividerPattern } from "@/shared/lib/divider-line-style";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { ColorInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectField } from "../ui/SelectField";
import { dividerInspectorColorValue, dividerInspectorParseColorChange } from "../utils/divider-color";
import { DIVIDER_LINE_STYLE_OPTIONS } from "../utils/divider-line-style-options";

import { DividerPatternFields } from "./DividerPatternFields";

import type { DividerElement } from "@/entities/project";
import type { DividerPattern } from "@/shared/lib/divider-line-style";

type DividerFieldsProps = {
  element: DividerElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const DividerFields = ({ element, onConfigChange }: DividerFieldsProps) => {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();
  const lineStyle = coerceDividerLineStyle(element.config.lineStyle);
  const pattern = coerceDividerPattern(element.config.pattern);

  const handleBlur = useCallback(() => {
    trackUmamiEvent("divider_layer_edit");
  }, []);

  const handleLineStyleChange = useCallback(
    (value: string) => {
      onConfigChange(element.id, {
        lineStyle: coerceDividerLineStyle(value),
      });
    },
    [element.id, onConfigChange],
  );

  const handlePatternChange = useCallback(
    (patch: Partial<DividerPattern>) => {
      onConfigChange(element.id, {
        pattern: { ...pattern, ...patch },
      });
    },
    [element.id, onConfigChange, pattern],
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
      <Field label={t("dividerShape")}>
        <SelectField
          onBlur={handleBlur}
          onChange={handleLineStyleChange}
          options={DIVIDER_LINE_STYLE_OPTIONS.map((option) => ({
            value: option.value,
            label: t(option.labelKey),
          }))}
          value={lineStyle}
        />
      </Field>

      <DividerPatternFields
        lineStyle={lineStyle}
        onBlur={handleBlur}
        onPatternChange={handlePatternChange}
        pattern={pattern}
      />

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
