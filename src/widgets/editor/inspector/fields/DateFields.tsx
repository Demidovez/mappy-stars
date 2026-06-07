import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { CmBackedPosterPxInput, ColorInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectField } from "../ui/SelectField";

import type { DateElement } from "@/entities/project";

type DateFieldsProps = {
  element: DateElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export function DateFields({ element, onConfigChange }: DateFieldsProps) {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const handleDateChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onConfigChange(element.id, { date: event.target.value }),
    [onConfigChange, element.id],
  );

  const handleFormatChange = useCallback(
    (value: string) => onConfigChange(element.id, { format: value }),
    [onConfigChange, element.id],
  );

  const handleColorChange = useCallback(
    (next: string) => onConfigChange(element.id, { color: next }),
    [onConfigChange, element.id],
  );

  const handleFontFamilyChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onConfigChange(element.id, { fontFamily: event.target.value }),
    [onConfigChange, element.id],
  );

  const handleFontSizePxChange = useCallback(
    (nextPx: number) =>
      onConfigChange(element.id, {
        fontSize: Math.max(1, nextPx),
      }),
    [onConfigChange, element.id],
  );

  const handleFontSizeKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) =>
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => element.config.fontSize,
        applyPx: (nextPx) =>
          onConfigChange(element.id, {
            fontSize: Math.max(1, nextPx),
          }),
        minPx: 1,
      }),
    [onConfigChange, element.id, element.config.fontSize],
  );

  const handleFontWeightChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) =>
      onConfigChange(element.id, {
        fontWeight: Number(event.target.value),
      }),
    [onConfigChange, element.id],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("dateField")}>
        <ShadcnInput type="date" value={element.config.date} onChange={handleDateChange} />
      </Field>

      <Field label={t("dateFormat")}>
        <SelectField
          value={element.config.format}
          onChange={handleFormatChange}
          options={[
            { value: "long", label: t("dateFormatLong") },
            { value: "short", label: t("dateFormatShort") },
            { value: "numeric", label: t("dateFormatNumeric") },
          ]}
        />
      </Field>

      <Field label={t("textColor")}>
        <ColorInput {...colorPickerSessionProps} value={element.config.color} onChange={handleColorChange} />
      </Field>

      <Field label={t("fontFamily")}>
        <ShadcnInput value={element.config.fontFamily} onChange={handleFontFamilyChange} />
      </Field>

      <Field label={t("fontSize")}>
        <CmBackedPosterPxInput
          px={element.config.fontSize}
          pxRounding="font"
          onPxChange={handleFontSizePxChange}
          onKeyDown={handleFontSizeKeyDown}
        />
      </Field>

      <Field label={t("fontWeight")}>
        <ShadcnInput type="number" value={element.config.fontWeight} onChange={handleFontWeightChange} />
      </Field>
    </div>
  );
}
