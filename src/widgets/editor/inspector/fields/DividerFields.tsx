import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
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

export function DividerFields({ element, onConfigChange }: DividerFieldsProps) {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const handleLineStyleChange = useCallback(
    (value: string) => {
      onConfigChange(element.id, {
        lineStyle: value === "dashed" ? "dashed" : "solid",
      });
    },
    [element.id, onConfigChange],
  );

  const handleColorChange = useCallback(
    (next: string) => {
      onConfigChange(element.id, dividerInspectorParseColorChange(next));
    },
    [element.id, onConfigChange],
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="-mx-4 h-px shrink-0 bg-border" aria-hidden />

      <Field label={t("dividerShape")}>
        <SelectField
          value={element.config.lineStyle}
          onChange={handleLineStyleChange}
          options={[
            { value: "solid", label: t("dividerLineSolidRounded") },
            { value: "dashed", label: t("dividerLineDashedRounded") },
          ]}
        />
      </Field>

      <div className="-mx-4 h-px shrink-0 bg-border" aria-hidden />

      <Field label={t("elementColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          value={dividerInspectorColorValue(element.config.color, element.config.opacity ?? 100)}
          onChange={handleColorChange}
        />
      </Field>
    </div>
  );
}
