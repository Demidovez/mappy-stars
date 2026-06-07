import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { ColorInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { dividerInspectorColorValue, dividerInspectorParseColorChange } from "../utils/divider-color";

import type { DividerElement } from "@/entities/project";

type DividerFieldsMultiProps = {
  elements: DividerElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export function DividerFieldsMulti({ elements, onConfigChange }: DividerFieldsMultiProps) {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const patchAll = useCallback(
    (patch: Record<string, unknown>) => {
      for (const element of elements) {
        onConfigChange(element.id, patch);
      }
    },
    [elements, onConfigChange],
  );

  const pickStr = (read: (e: DividerElement) => string) => {
    const first = elements[0];

    if (first == null) {
      return null;
    }

    const v0 = read(first);

    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const pickNum = (read: (e: DividerElement) => number) => {
    const first = elements[0];

    if (first == null) {
      return null;
    }

    const v0 = read(first);

    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const colorU = pickStr((e) => e.config.color);
  const lineStyleU = pickStr((e) => e.config.lineStyle);
  const opacityU = pickNum((e) => e.config.opacity);
  const first = elements[0];

  const mergedColorValue = dividerInspectorColorValue(
    colorU ?? first?.config.color ?? "#000000",
    opacityU ?? first?.config.opacity ?? 100,
  );

  const handleLineStyleChange = useCallback(
    (value: string) => {
      patchAll({ lineStyle: value === "dashed" ? "dashed" : "solid" });
    },
    [patchAll],
  );

  const handleColorChange = useCallback(
    (next: string) => {
      patchAll(dividerInspectorParseColorChange(next));
    },
    [patchAll],
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="-mx-4 h-px shrink-0 bg-border" aria-hidden />

      <Field label={t("dividerShape")}>
        <SelectFieldMixed
          value={lineStyleU}
          mixedLabel={t("inspectorMixedValues")}
          onChange={handleLineStyleChange}
          options={[
            { value: "solid", label: t("dividerLineSolidRounded") },
            { value: "dashed", label: t("dividerLineDashedRounded") },
          ]}
        />
      </Field>

      <div className="-mx-4 h-px shrink-0 bg-border" aria-hidden />

      <Field label={t("elementColor")}>
        <ColorInput {...colorPickerSessionProps} value={mergedColorValue} onChange={handleColorChange} />
      </Field>
    </div>
  );
}
