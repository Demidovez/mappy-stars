import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import {
  resolveTextLetterSpacingPx,
  resolveTextLineHeight,
  resolveTextVerticalAlign,
} from "@/shared/lib/text-typography";
import { Textarea } from "@/shared/ui";

import { Field } from "../ui/Field";
import { pickUniform } from "../utils/pick-uniform";

import { TextTypographyFields } from "./TextTypographyFields";

import type { TextElement } from "@/entities/project";

type TextFieldsMultiProps = {
  elements: TextElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const TextFieldsMulti = ({ elements, onConfigChange }: TextFieldsMultiProps) => {
  const textU = pickUniform(elements, (e) => e.config.text);
  const colorU = pickUniform(elements, (e) => e.config.color);
  const fontU = pickUniform(elements, (e) => e.config.fontFamily);
  const fontWeightU = pickUniform(elements, (e) => e.config.fontWeight);
  const sizeU = pickUniform(elements, (e) => e.config.fontSize);
  const letterSpacingU = pickUniform(elements, (e) => resolveTextLetterSpacingPx(e.config.letterSpacing));
  const lineHeightU = pickUniform(elements, (e) => resolveTextLineHeight(e.config.lineHeight));
  const alignU = pickUniform(elements, (e) => e.config.align);
  const verticalAlignU = pickUniform(elements, (e) => resolveTextVerticalAlign(e.config.verticalAlign));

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

  const resolveRenderWeight = useCallback(
    (family: string) => snapGoogleFontWeight(family, fontWeightU ?? elements[0]?.config.fontWeight),
    [elements, fontWeightU],
  );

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

      <TextTypographyFields
        fontFamiliesForWeight={fontU === null ? elements.map((element) => element.config.fontFamily) : undefined}
        onPatch={patchAll}
        resolveRenderWeight={resolveRenderWeight}
        values={{
          align: alignU,
          color: colorU ?? elements[0]?.config.color ?? "",
          fontFamily: fontU,
          fontSize: sizeU,
          fontWeight: fontWeightU,
          letterSpacing: letterSpacingU,
          lineHeight: lineHeightU,
          verticalAlign: verticalAlignU,
        }}
      />
    </div>
  );
};
