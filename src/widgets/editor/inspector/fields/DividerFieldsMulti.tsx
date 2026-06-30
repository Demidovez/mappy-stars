import { useCallback } from "react";

import { coerceDividerLineStyle, coerceDividerPattern } from "@/shared/lib/divider-line-style";
import { useLocale } from "@/shared/lib/i18n";
import { ColorInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { dividerInspectorColorValue, dividerInspectorParseColorChange } from "../utils/divider-color";
import { DIVIDER_LINE_STYLE_OPTIONS } from "../utils/divider-line-style-options";
import { pickUniform } from "../utils/pick-uniform";

import { DividerPatternFields } from "./DividerPatternFields";

import type { DividerElement } from "@/entities/project";
import type { DividerPattern } from "@/shared/lib/divider-line-style";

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
  const lineStyle = coerceDividerLineStyle(lineStyleU ?? first?.config.lineStyle);
  const pattern = coerceDividerPattern(first?.config.pattern);

  const mergedColorValue = dividerInspectorColorValue(
    colorU ?? first?.config.color ?? "#000000",
    opacityU ?? first?.config.opacity ?? 100,
  );

  const handleLineStyleChange = useCallback(
    (value: string) => {
      patchAll({ lineStyle: coerceDividerLineStyle(value) });
    },
    [patchAll],
  );

  const handlePatternChange = useCallback(
    (patch: Partial<DividerPattern>) => {
      for (const element of elements) {
        onConfigChange(element.id, {
          pattern: { ...coerceDividerPattern(element.config.pattern), ...patch },
        });
      }
    },
    [elements, onConfigChange],
  );

  const handleColorChange = useCallback(
    (next: string) => {
      patchAll(dividerInspectorParseColorChange(next));
    },
    [patchAll],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("dividerShape")}>
        <SelectFieldMixed
          mixedLabel={t("inspectorMixedValues")}
          onChange={handleLineStyleChange}
          options={DIVIDER_LINE_STYLE_OPTIONS.map((option) => ({
            value: option.value,
            label: t(option.labelKey),
          }))}
          value={lineStyleU}
        />
      </Field>

      {lineStyleU ? (
        <DividerPatternFields lineStyle={lineStyle} onPatternChange={handlePatternChange} pattern={pattern} />
      ) : null}

      <Field label={t("elementColor")}>
        <ColorInput {...colorPickerSessionProps} onChange={handleColorChange} value={mergedColorValue} />
      </Field>
    </div>
  );
};
