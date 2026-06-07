import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { CmBackedPosterPxInput, ColorInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { pickUniform } from "../utils/pick-uniform";

import type { DateElement } from "@/entities/project";

type DateFieldsMultiProps = {
  elements: DateElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const DateFieldsMulti = ({ elements, onConfigChange }: DateFieldsMultiProps) => {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();
  const dateU = pickUniform(elements, (e) => e.config.date);
  const formatU = pickUniform(elements, (e) => e.config.format);
  const colorU = pickUniform(elements, (e) => e.config.color);
  const fontU = pickUniform(elements, (e) => e.config.fontFamily);
  const sizeU = pickUniform(elements, (e) => e.config.fontSize);
  const weightU = pickUniform(elements, (e) => e.config.fontWeight);

  const patchAll = useCallback(
    (patch: Record<string, unknown>) => {
      for (const element of elements) {
        onConfigChange(element.id, patch);
      }
    },
    [elements, onConfigChange],
  );

  const handleDateChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ date: event.target.value }),
    [patchAll],
  );

  const handleFormatChange = useCallback((value: string) => patchAll({ format: value }), [patchAll]);
  const handleColorChange = useCallback((next: string) => patchAll({ color: next }), [patchAll]);

  const handleFontFamilyChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ fontFamily: event.target.value }),
    [patchAll],
  );

  const handleFontSizePxChange = useCallback(
    (nextPx: number) => patchAll({ fontSize: Math.max(1, nextPx) }),
    [patchAll],
  );

  const handleFontSizeKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (sizeU === null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => sizeU,
        applyPx: (nextPx) => patchAll({ fontSize: Math.max(1, nextPx) }),
        minPx: 1,
      });
    },
    [patchAll, sizeU],
  );

  const handleFontWeightChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ fontWeight: Number(event.target.value) }),
    [patchAll],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("dateField")}>
        <ShadcnInput
          onChange={handleDateChange}
          placeholder={dateU === null ? t("inspectorMixedValues") : undefined}
          type="date"
          value={dateU ?? ""}
        />
      </Field>

      <Field label={t("dateFormat")}>
        <SelectFieldMixed
          mixedLabel={t("inspectorMixedValues")}
          onChange={handleFormatChange}
          options={[
            { value: "long", label: t("dateFormatLong") },
            { value: "short", label: t("dateFormatShort") },
            { value: "numeric", label: t("dateFormatNumeric") },
          ]}
          value={formatU}
        />
      </Field>

      <Field label={t("textColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          onChange={handleColorChange}
          value={colorU ?? elements[0]?.config.color ?? ""}
        />
      </Field>

      <Field label={t("fontFamily")}>
        <ShadcnInput
          onChange={handleFontFamilyChange}
          placeholder={fontU === null ? t("inspectorMixedValues") : undefined}
          value={fontU ?? ""}
        />
      </Field>

      <Field label={t("fontSize")}>
        <CmBackedPosterPxInput
          mixedPlaceholder={sizeU === null ? t("inspectorMixedValues") : undefined}
          onKeyDown={handleFontSizeKeyDown}
          onPxChange={handleFontSizePxChange}
          px={sizeU}
          pxRounding="font"
        />
      </Field>

      <Field label={t("fontWeight")}>
        <ShadcnInput
          onChange={handleFontWeightChange}
          placeholder={weightU === null ? t("inspectorMixedValues") : undefined}
          type="number"
          value={weightU ?? ""}
        />
      </Field>
    </div>
  );
};
