import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { CmBackedPosterPxInput, ColorInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectField } from "../ui/SelectField";

import type { DateElement } from "@/entities/project";

type DateFieldsProps = {
  element: DateElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const DateFields = ({ element, onConfigChange }: DateFieldsProps) => {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const handleBlur = useCallback(() => {
    trackUmamiEvent("date_layer_edit");
  }, []);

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
        <ShadcnInput onBlur={handleBlur} onChange={handleDateChange} type="date" value={element.config.date} />
      </Field>

      <Field label={t("dateFormat")}>
        <SelectField
          onChange={handleFormatChange}
          options={[
            { value: "long", label: t("dateFormatLong") },
            { value: "short", label: t("dateFormatShort") },
            { value: "numeric", label: t("dateFormatNumeric") },
          ]}
          value={element.config.format}
        />
      </Field>

      <Field label={t("textColor")}>
        <ColorInput {...colorPickerSessionProps} onChange={handleColorChange} value={element.config.color} />
      </Field>

      <Field label={t("fontFamily")}>
        <ShadcnInput onChange={handleFontFamilyChange} value={element.config.fontFamily} />
      </Field>

      <Field label={t("fontSize")}>
        <CmBackedPosterPxInput
          onKeyDown={handleFontSizeKeyDown}
          onPxChange={handleFontSizePxChange}
          px={element.config.fontSize}
          pxRounding="font"
        />
      </Field>

      <Field label={t("fontWeight")}>
        <ShadcnInput onChange={handleFontWeightChange} type="number" value={element.config.fontWeight} />
      </Field>
    </div>
  );
};
