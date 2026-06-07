import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { CmBackedPosterPxInput, ColorInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectField } from "../ui/SelectField";

import type { CoordinatesElement } from "@/entities/project";
import type { KeyboardEvent } from "react";

type CoordinatesFieldsProps = {
  element: CoordinatesElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export function CoordinatesFields({ element, onConfigChange }: CoordinatesFieldsProps) {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const handleLatChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onConfigChange(element.id, { lat: Number(event.target.value) }),
    [onConfigChange, element.id],
  );

  const handleLonChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onConfigChange(element.id, { lon: Number(event.target.value) }),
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
    (nextPx: number) => onConfigChange(element.id, { fontSize: Math.max(1, nextPx) }),
    [onConfigChange, element.id],
  );

  const handleFontSizeKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) =>
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => element.config.fontSize,
        applyPx: (nextPx) => onConfigChange(element.id, { fontSize: Math.max(1, nextPx) }),
        minPx: 1,
      }),
    [onConfigChange, element.id, element.config.fontSize],
  );

  const handleAlignChange = useCallback(
    (value: string) => onConfigChange(element.id, { align: value }),
    [onConfigChange, element.id],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("latField")}>
        <ShadcnInput type="number" step="any" value={element.config.lat} onChange={handleLatChange} />
      </Field>

      <Field label={t("lonField")}>
        <ShadcnInput type="number" step="any" value={element.config.lon} onChange={handleLonChange} />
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

      <Field label={t("align")}>
        <SelectField
          value={element.config.align}
          onChange={handleAlignChange}
          options={[
            { value: "left", label: t("left") },
            { value: "center", label: t("center") },
            { value: "right", label: t("right") },
          ]}
        />
      </Field>
    </div>
  );
}
