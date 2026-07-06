import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { resolveTextLetterSpacingPx, resolveTextLineHeight } from "@/shared/lib/text-typography";
import { CmBackedPosterPxInput, ColorInput, LineHeightPercentInput, Textarea } from "@/shared/ui";

import { Field } from "../ui/Field";
import { FontFamilyCombobox } from "../ui/FontFamilyCombobox";
import { FontWeightSelect } from "../ui/FontWeightSelect";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { TextAlignField } from "../ui/TextAlignField";
import { pickUniform } from "../utils/pick-uniform";

import type { TextAlign, TextElement } from "@/entities/project";

type TextFieldsMultiProps = {
  elements: TextElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const TextFieldsMulti = ({ elements, onConfigChange }: TextFieldsMultiProps) => {
  const colorPickerSessionProps = useInspectorColorPickerSession();
  const textU = pickUniform(elements, (e) => e.config.text);
  const colorU = pickUniform(elements, (e) => e.config.color);
  const fontU = pickUniform(elements, (e) => e.config.fontFamily);
  const fontWeightU = pickUniform(elements, (e) => e.config.fontWeight);
  const sizeU = pickUniform(elements, (e) => e.config.fontSize);
  const letterSpacingU = pickUniform(elements, (e) => resolveTextLetterSpacingPx(e.config.letterSpacing));
  const lineHeightU = pickUniform(elements, (e) => resolveTextLineHeight(e.config.lineHeight));
  const alignU = pickUniform(elements, (e) => e.config.align);

  const patchAll = useCallback(
    (patch: Record<string, unknown>) => {
      for (const element of elements) {
        onConfigChange(element.id, patch);
      }
    },
    [elements, onConfigChange],
  );

  const handleTextChange = useCallback(
    (event: React.ChangeEvent<HTMLTextAreaElement>) => patchAll({ text: event.target.value }),
    [patchAll],
  );

  const handleColorChange = useCallback((next: string) => patchAll({ color: next }), [patchAll]);

  const handleFontFamilyChange = useCallback(
    (fontFamily: string) => {
      const referenceWeight = fontWeightU ?? elements[0]?.config.fontWeight;

      patchAll({
        fontFamily,
        fontWeight: snapGoogleFontWeight(fontFamily, referenceWeight),
      });
    },
    [elements, fontWeightU, patchAll],
  );

  const resolveRenderWeight = useCallback(
    (family: string) => snapGoogleFontWeight(family, fontWeightU ?? elements[0]?.config.fontWeight),
    [elements, fontWeightU],
  );

  const handleFontWeightChange = useCallback((fontWeight: number) => patchAll({ fontWeight }), [patchAll]);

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

  const handleAlignChange = useCallback((align: TextAlign) => patchAll({ align }), [patchAll]);
  const handleLetterSpacingPxChange = useCallback((nextPx: number) => patchAll({ letterSpacing: nextPx }), [patchAll]);

  const handleLetterSpacingKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (letterSpacingU === null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => letterSpacingU,
        applyPx: (nextPx) => patchAll({ letterSpacing: nextPx }),
      });
    },
    [patchAll, letterSpacingU],
  );

  const handleLineHeightChange = useCallback((lineHeight: number) => patchAll({ lineHeight }), [patchAll]);

  return (
    <div className="flex flex-col gap-3">
      <Field label="Text">
        <Textarea
          onChange={handleTextChange}
          placeholder={textU === null ? "Various" : undefined}
          rows={4}
          value={textU ?? ""}
        />
      </Field>

      <Field label="Text color">
        <ColorInput
          {...colorPickerSessionProps}
          onChange={handleColorChange}
          value={colorU ?? elements[0]?.config.color ?? ""}
        />
      </Field>

      <Field label="Font family">
        <FontFamilyCombobox
          mixedPlaceholder={fontU === null ? "Various" : undefined}
          onChange={handleFontFamilyChange}
          resolveRenderWeight={resolveRenderWeight}
          value={fontU}
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Font weight">
          <FontWeightSelect
            fontFamilies={fontU === null ? elements.map((element) => element.config.fontFamily) : undefined}
            fontFamily={fontU}
            mixedPlaceholder={fontWeightU === null ? "Various" : undefined}
            onChange={handleFontWeightChange}
            value={fontWeightU}
          />
        </Field>

        <Field label="Font size (cm)">
          <CmBackedPosterPxInput
            mixedPlaceholder={sizeU === null ? "Various" : undefined}
            onKeyDown={handleFontSizeKeyDown}
            onPxChange={handleFontSizePxChange}
            px={sizeU}
            pxRounding="font"
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Letter spacing (cm)">
          <CmBackedPosterPxInput
            mixedPlaceholder={letterSpacingU === null ? "Various" : undefined}
            onKeyDown={handleLetterSpacingKeyDown}
            onPxChange={handleLetterSpacingPxChange}
            px={letterSpacingU}
            pxRounding="font"
          />
        </Field>

        <Field label="Line height (%)">
          <LineHeightPercentInput
            lineHeight={lineHeightU}
            mixedPlaceholder={lineHeightU === null ? "Various" : undefined}
            onLineHeightChange={handleLineHeightChange}
          />
        </Field>
      </div>

      <Field label="Alignment">
        <TextAlignField onChange={handleAlignChange} value={alignU} />
      </Field>
    </div>
  );
};
