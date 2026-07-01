import { useCallback } from "react";

import { coerceDividerPattern, coerceDividerType } from "@/shared/lib/divider-type";
import { useLocale } from "@/shared/lib/i18n";
import { ColorInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { dividerInspectorColorValue, dividerInspectorParseColorChange } from "../utils/divider-color";
import { DIVIDER_TYPE_OPTIONS } from "../utils/divider-type-options";
import { pickUniform } from "../utils/pick-uniform";

import { DividerPatternFields } from "./DividerPatternFields";

import type { DividerElement } from "@/entities/project";
import type { DividerPattern } from "@/shared/lib/divider-type";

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
  const dividerTypeU = pickUniform(elements, (e) => coerceDividerType(e.config.type));
  const opacityU = pickUniform(elements, (e) => e.config.opacity);
  const first = elements[0];
  const dividerType = coerceDividerType(first?.config.type);
  const pattern = coerceDividerPattern(first?.config.pattern);

  const mergedColorValue = dividerInspectorColorValue(
    colorU ?? first?.config.color ?? "#000000",
    opacityU ?? first?.config.opacity ?? 100,
  );

  const handleTypeChange = useCallback(
    (value: string) => {
      patchAll({ type: coerceDividerType(value) });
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
      <Field label={t("dividerType")}>
        <SelectFieldMixed
          mixedLabel={t("inspectorMixedValues")}
          onChange={handleTypeChange}
          options={DIVIDER_TYPE_OPTIONS.map((option) => ({
            value: option.value,
            label: t(option.labelKey),
          }))}
          value={dividerTypeU}
        />
      </Field>

      {dividerTypeU ? (
        <DividerPatternFields dividerType={dividerType} onPatternChange={handlePatternChange} pattern={pattern} />
      ) : null}

      <Field label={t("elementColor")}>
        <ColorInput {...colorPickerSessionProps} onChange={handleColorChange} value={mergedColorValue} />
      </Field>
    </div>
  );
};
