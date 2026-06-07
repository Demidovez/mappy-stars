import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { ColorInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { dividerInspectorColorValue, dividerInspectorParseColorChange } from "../utils/divider-color";
import { pickUniform } from "../utils/pick-uniform";

import type { DividerElement } from "@/entities/project";

type DividerFieldsMultiProps = {
  elements: DividerElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const DividerFieldsMulti = ({ elements, onConfigChange }: DividerFieldsMultiProps) => {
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

  const colorU = pickUniform(elements, (e) => e.config.color);
  const lineStyleU = pickUniform(elements, (e) => e.config.lineStyle);
  const opacityU = pickUniform(elements, (e) => e.config.opacity);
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
      <div aria-hidden className="-mx-4 h-px shrink-0 bg-border" />

      <Field label={t("dividerShape")}>
        <SelectFieldMixed
          mixedLabel={t("inspectorMixedValues")}
          onChange={handleLineStyleChange}
          options={[
            { value: "solid", label: t("dividerLineSolidRounded") },
            { value: "dashed", label: t("dividerLineDashedRounded") },
          ]}
          value={lineStyleU}
        />
      </Field>

      <div aria-hidden className="-mx-4 h-px shrink-0 bg-border" />

      <Field label={t("elementColor")}>
        <ColorInput {...colorPickerSessionProps} onChange={handleColorChange} value={mergedColorValue} />
      </Field>
    </div>
  );
};
