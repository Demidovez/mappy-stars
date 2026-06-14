import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { ColorInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectField } from "../ui/SelectField";
import { dividerInspectorColorValue, dividerInspectorParseColorChange } from "../utils/divider-color";

import type { DividerElement } from "@/entities/project";

type DividerFieldsProps = {
  element: DividerElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const DividerFields = ({ element, onConfigChange }: DividerFieldsProps) => {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const handleBlur = useCallback(() => {
    trackUmamiEvent("divider_layer_edit");
  }, []);

  const handleLineStyleChange = useCallback(
    (value: string) => {
      onConfigChange(element.id, {
        lineStyle: value === "dashed" ? "dashed" : "solid",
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

  return (
    <div className="flex flex-col gap-3">
      <div aria-hidden className="-mx-4 h-px shrink-0 bg-border" />

      <Field label={t("dividerShape")}>
        <SelectField
          onBlur={handleBlur}
          onChange={handleLineStyleChange}
          options={[
            { value: "solid", label: t("dividerLineSolidRounded") },
            { value: "dashed", label: t("dividerLineDashedRounded") },
          ]}
          value={element.config.lineStyle}
        />
      </Field>

      <div aria-hidden className="-mx-4 h-px shrink-0 bg-border" />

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
