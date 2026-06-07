import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { CmBackedPosterPxInput, ColorInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";

import type { DateElement } from "@/entities/project";

type DateFieldsMultiProps = {
  elements: DateElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export function DateFieldsMulti({ elements, onConfigChange }: DateFieldsMultiProps) {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const pickStr = (read: (e: DateElement) => string) => {
    const first = elements[0];

    if (first == null) {
      return null;
    }

    const v0 = read(first);

    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const pickNum = (read: (e: DateElement) => number) => {
    const first = elements[0];

    if (first == null) {
      return null;
    }

    const v0 = read(first);

    return elements.every((e) => read(e) === v0) ? v0 : null;
  };

  const dateU = pickStr((e) => e.config.date);
  const formatU = pickStr((e) => e.config.format);
  const colorU = pickStr((e) => e.config.color);
  const fontU = pickStr((e) => e.config.fontFamily);
  const sizeU = pickNum((e) => e.config.fontSize);
  const weightU = pickNum((e) => e.config.fontWeight);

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
      if (sizeU == null) {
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
          type="date"
          value={dateU ?? ""}
          placeholder={dateU == null ? t("inspectorMixedValues") : undefined}
          onChange={handleDateChange}
        />
      </Field>

      <Field label={t("dateFormat")}>
        <SelectFieldMixed
          value={formatU}
          mixedLabel={t("inspectorMixedValues")}
          onChange={handleFormatChange}
          options={[
            { value: "long", label: t("dateFormatLong") },
            { value: "short", label: t("dateFormatShort") },
            { value: "numeric", label: t("dateFormatNumeric") },
          ]}
        />
      </Field>

      <Field label={t("textColor")}>
        <ColorInput
          {...colorPickerSessionProps}
          value={colorU ?? elements[0]?.config.color ?? ""}
          onChange={handleColorChange}
        />
      </Field>

      <Field label={t("fontFamily")}>
        <ShadcnInput
          value={fontU ?? ""}
          placeholder={fontU == null ? t("inspectorMixedValues") : undefined}
          onChange={handleFontFamilyChange}
        />
      </Field>

      <Field label={t("fontSize")}>
        <CmBackedPosterPxInput
          px={sizeU}
          pxRounding="font"
          mixedPlaceholder={sizeU == null ? t("inspectorMixedValues") : undefined}
          onPxChange={handleFontSizePxChange}
          onKeyDown={handleFontSizeKeyDown}
        />
      </Field>

      <Field label={t("fontWeight")}>
        <ShadcnInput
          type="number"
          value={weightU ?? ""}
          placeholder={weightU == null ? t("inspectorMixedValues") : undefined}
          onChange={handleFontWeightChange}
        />
      </Field>
    </div>
  );
}
