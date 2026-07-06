import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { resolveTextLetterSpacingPx } from "@/shared/lib/text-typography";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { CmBackedPosterPxInput, ColorInput, LineHeightPercentInput, Textarea } from "@/shared/ui";

import { Field } from "../ui/Field";
import { FontFamilyCombobox } from "../ui/FontFamilyCombobox";
import { FontWeightSelect } from "../ui/FontWeightSelect";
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

  const handleFontWeightChange = useCallback(
    (fontWeight: number) => onConfigChange(element.id, { fontWeight }),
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

  const handleLetterSpacingPxChange = useCallback(
    (nextPx: number) => onConfigChange(element.id, { letterSpacing: nextPx }),
    [onConfigChange, element.id],
  );

  const handleLetterSpacingKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) =>
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => resolveTextLetterSpacingPx(element.config.letterSpacing),
        applyPx: (nextPx) => onConfigChange(element.id, { letterSpacing: nextPx }),
      }),
    [onConfigChange, element.id, element.config.letterSpacing],
  );

  const handleLineHeightChange = useCallback(
    (lineHeight: number) => onConfigChange(element.id, { lineHeight }),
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
        <FontFamilyCombobox
          onBlur={handleBlur}
          onChange={handleFontFamilyChange}
          resolveRenderWeight={resolveRenderWeight}
          value={element.config.fontFamily}
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Font weight">
          <FontWeightSelect
            fontFamily={element.config.fontFamily}
            onChange={handleFontWeightChange}
            value={element.config.fontWeight}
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
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Letter spacing (cm)">
          <CmBackedPosterPxInput
            onKeyDown={handleLetterSpacingKeyDown}
            onPxChange={handleLetterSpacingPxChange}
            px={resolveTextLetterSpacingPx(element.config.letterSpacing)}
            pxRounding="font"
          />
        </Field>

        <Field label="Line height (%)">
          <LineHeightPercentInput lineHeight={element.config.lineHeight} onLineHeightChange={handleLineHeightChange} />
        </Field>
      </div>

      <Field label="Alignment">
        <TextAlignField onChange={handleAlignChange} value={element.config.align} />
      </Field>
    </div>
  );
};
