import { useCallback } from "react";

import {
  coerceDividerCustomShape,
  defaultDividerCustomShapeSource,
  type DividerCustomShapeSource,
  dividerHeightForCustomShapeWidth,
} from "@/shared/lib/divider-shapes/custom-shape";
import { coerceDividerPattern, coerceDividerType } from "@/shared/lib/divider-type";
import { DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON } from "@/shared/lib/export-credit-pricing";
import { useLocale } from "@/shared/lib/i18n";
import { ColorInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { dividerInspectorColorValue, dividerInspectorParseColorChange } from "../utils/divider-color";
import { DIVIDER_TYPE_OPTIONS } from "../utils/divider-type-options";
import { pickUniform } from "../utils/pick-uniform";

import { DividerCustomShapePicker } from "./DividerCustomShapePicker";
import { DividerPatternFields } from "./DividerPatternFields";

import type { DividerElement } from "@/entities/project";
import type { ApiUser } from "@/shared/api/types";
import type { DividerPattern } from "@/shared/lib/divider-type";

type DividerFieldsMultiProps = {
  elements: DividerElement[];
  user: ApiUser | null;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onElementChange: (elementId: string, patch: Partial<DividerElement>) => void;
};

export const DividerFieldsMulti = ({ elements, onConfigChange, onElementChange, user }: DividerFieldsMultiProps) => {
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
  const customShapeU = pickUniform(elements, (e) => JSON.stringify(coerceDividerCustomShape(e.config.customShape)));
  const customShape = coerceDividerCustomShape(first?.config.customShape);

  const mergedColorValue = dividerInspectorColorValue(
    colorU ?? first?.config.color ?? "#000000",
    opacityU ?? first?.config.opacity ?? 100,
  );

  const handleTypeChange = useCallback(
    (value: string) => {
      const nextType = coerceDividerType(value);

      if (nextType === "custom-shape") {
        const nextCustomShape = defaultDividerCustomShapeSource();

        patchAll({
          type: nextType,
          customShape: nextCustomShape,
        });

        for (const element of elements) {
          onElementChange(element.id, {
            height: dividerHeightForCustomShapeWidth(element.width, nextCustomShape),
          });
        }

        return;
      }

      patchAll({ type: nextType });
    },
    [elements, onElementChange, patchAll],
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

  const handleCustomShapeChange = useCallback(
    (nextCustomShape: DividerCustomShapeSource) => {
      patchAll({ customShape: nextCustomShape });

      for (const element of elements) {
        onElementChange(element.id, {
          height: dividerHeightForCustomShapeWidth(element.width, nextCustomShape),
        });
      }
    },
    [elements, onElementChange, patchAll],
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
            creditAddon: option.value === "custom-shape" ? DIVIDER_CUSTOM_SHAPE_EXPORT_ADDON : undefined,
            label: t(option.labelKey),
            value: option.value,
          }))}
          value={dividerTypeU}
        />
      </Field>

      {dividerTypeU === "custom-shape" ? (
        customShapeU ? (
          <DividerCustomShapePicker
            color={colorU ?? first?.config.color ?? "#000000"}
            customShape={customShape}
            onCustomShapeChange={handleCustomShapeChange}
            opacity={opacityU ?? first?.config.opacity ?? 100}
            user={user}
          />
        ) : (
          <p className="text-sm text-muted-foreground">{t("inspectorMixedValues")}</p>
        )
      ) : dividerTypeU ? (
        <DividerPatternFields dividerType={dividerType} onPatternChange={handlePatternChange} pattern={pattern} />
      ) : null}

      <Field label={t("elementColor")}>
        <ColorInput {...colorPickerSessionProps} onChange={handleColorChange} value={mergedColorValue} />
      </Field>
    </div>
  );
};
