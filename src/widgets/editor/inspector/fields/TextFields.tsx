import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { CmBackedPosterPxInput, ColorInput, Input as ShadcnInput, Textarea } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { SelectField } from "../ui/SelectField";

import type { TextElement } from "@/entities/project";

type TextFieldsProps = {
  element: TextElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const TextFields = ({ element, onConfigChange }: TextFieldsProps) => {
  const { t } = useLocale();
  const colorPickerSessionProps = useInspectorColorPickerSession();

  const handleBlur = useCallback(() => {
    trackUmamiEvent("text_layer_edit");
  }, []);

  const handleTextChange = useCallback(
    (event: React.ChangeEvent<HTMLTextAreaElement>) => onConfigChange(element.id, { text: event.target.value }),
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

  const handleAlignChange = useCallback(
    (value: string) => onConfigChange(element.id, { align: value }),
    [onConfigChange, element.id],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label={t("textField")}>
        <Textarea onBlur={handleBlur} onChange={handleTextChange} rows={4} value={element.config.text} />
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

      <Field label={t("align")}>
        <SelectField
          onChange={handleAlignChange}
          options={[
            { value: "left", label: t("left") },
            { value: "center", label: t("center") },
            { value: "right", label: t("right") },
          ]}
          value={element.config.align}
        />
      </Field>
    </div>
  );
};
