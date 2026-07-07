import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import {
  resolveTextLetterSpacingPx,
  resolveTextLineHeight,
  resolveTextVerticalAlign,
} from "@/shared/lib/text-typography";
import { Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { pickUniform } from "../utils/pick-uniform";

import { TextTypographyFields } from "./TextTypographyFields";

import type { DateElement } from "@/entities/project";

type DateFieldsMultiProps = {
  elements: DateElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const DateFieldsMulti = ({ elements, onConfigChange }: DateFieldsMultiProps) => {
  const dateU = pickUniform(elements, (e) => e.config.date);
  const formatU = pickUniform(elements, (e) => e.config.format);
  const colorU = pickUniform(elements, (e) => e.config.color);
  const fontU = pickUniform(elements, (e) => e.config.fontFamily);
  const sizeU = pickUniform(elements, (e) => e.config.fontSize);
  const weightU = pickUniform(elements, (e) => e.config.fontWeight);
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

  const handleDateChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ date: event.target.value }),
    [patchAll],
  );

  const handleFormatChange = useCallback((value: string) => patchAll({ format: value }), [patchAll]);

  const resolveRenderWeight = useCallback(
    (family: string) => snapGoogleFontWeight(family, weightU ?? elements[0]?.config.fontWeight),
    [elements, weightU],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label="Date">
        <ShadcnInput
          onChange={handleDateChange}
          placeholder={dateU === null ? "Various" : undefined}
          type="date"
          value={dateU ?? ""}
        />
      </Field>

      <Field label="Date format">
        <SelectFieldMixed
          mixedLabel="Various"
          onChange={handleFormatChange}
          options={[
            { value: "long", label: "Long" },
            { value: "short", label: "Short" },
            { value: "numeric", label: "Numeric" },
          ]}
          value={formatU}
        />
      </Field>

      <TextTypographyFields
        fontFamiliesForWeight={fontU === null ? elements.map((element) => element.config.fontFamily) : undefined}
        onPatch={patchAll}
        resolveRenderWeight={resolveRenderWeight}
        values={{
          align: alignU ?? null,
          color: colorU ?? elements[0]?.config.color ?? "",
          fontFamily: fontU,
          fontSize: sizeU,
          fontWeight: weightU,
          letterSpacing: letterSpacingU,
          lineHeight: lineHeightU,
          verticalAlign: verticalAlignU,
        }}
      />
    </div>
  );
};
