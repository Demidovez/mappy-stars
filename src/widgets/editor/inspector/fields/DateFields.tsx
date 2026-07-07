import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { CmBackedPosterPxInput, ColorInput, Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { FontFamilyCombobox } from "../ui/FontFamilyCombobox";
import { FontWeightSelect } from "../ui/FontWeightSelect";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectField } from "../ui/SelectField";

import type { DateElement } from "@/entities/project";

type DateFieldsProps = {
  element: DateElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const DateFields = ({ element, onConfigChange }: DateFieldsProps) => {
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
    (fontFamily: string) =>
      onConfigChange(element.id, {
        fontFamily,
        fontWeight: snapGoogleFontWeight(fontFamily, element.config.fontWeight),
      }),
    [onConfigChange, element.config.fontWeight, element.id],
  );

  const resolveRenderWeight = useCallback(
    (family: string) => snapGoogleFontWeight(family, element.config.fontWeight),
    [element.config.fontWeight],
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
    (fontWeight: number) => onConfigChange(element.id, { fontWeight }),
    [onConfigChange, element.id],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label="Date">
        <ShadcnInput onBlur={handleBlur} onChange={handleDateChange} type="date" value={element.config.date} />
      </Field>

      <Field label="Date format">
        <SelectField
          onChange={handleFormatChange}
          options={[
            { value: "long", label: "Long" },
            { value: "short", label: "Short" },
            { value: "numeric", label: "Numeric" },
          ]}
          value={element.config.format}
        />
      </Field>

      <Field label="Text color">
        <ColorInput {...colorPickerSessionProps} onChange={handleColorChange} value={element.config.color} />
      </Field>

      <Field label="Font family">
        <FontFamilyCombobox
          onBlur={handleBlur}
          onChange={handleFontFamilyChange}
          resolveRenderWeight={resolveRenderWeight}
          value={element.config.fontFamily}
        />
      </Field>

      <Field label="Font size (cm)">
        <CmBackedPosterPxInput
          onKeyDown={handleFontSizeKeyDown}
          onPxChange={handleFontSizePxChange}
          px={element.config.fontSize}
          pxRounding="font"
        />
      </Field>

      <Field label="Font weight">
        <FontWeightSelect
          fontFamily={element.config.fontFamily}
          onChange={handleFontWeightChange}
          value={element.config.fontWeight}
        />
      </Field>
    </div>
  );
};
