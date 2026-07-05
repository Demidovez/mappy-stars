import { useCallback } from "react";

import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { CmBackedPosterPxInput, ColorInput, Input as ShadcnInput, Textarea } from "@/shared/ui";

import { Field } from "../ui/Field";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { TextAlignField } from "../ui/TextAlignField";

import type { TextAlign, TextElement } from "@/entities/project";

type TextFieldsProps = {
  element: TextElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const TextFields = ({ element, onConfigChange }: TextFieldsProps) => {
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
    (align: TextAlign) => onConfigChange(element.id, { align }),
    [onConfigChange, element.id],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label="Text">
        <Textarea onBlur={handleBlur} onChange={handleTextChange} rows={4} value={element.config.text} />
      </Field>

      <Field label="Text color">
        <ColorInput {...colorPickerSessionProps} onChange={handleColorChange} value={element.config.color} />
      </Field>

      <Field label="Font family">
        <ShadcnInput onChange={handleFontFamilyChange} value={element.config.fontFamily} />
      </Field>

      <Field label="Font size (cm)">
        <CmBackedPosterPxInput
          onKeyDown={handleFontSizeKeyDown}
          onPxChange={handleFontSizePxChange}
          px={element.config.fontSize}
          pxRounding="font"
        />
      </Field>

      <Field label="Alignment">
        <TextAlignField onChange={handleAlignChange} value={element.config.align} />
      </Field>
    </div>
  );
};
