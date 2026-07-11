import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import {
  resolveTextLetterSpacingPx,
  resolveTextLineHeight,
  resolveTextVerticalAlign,
} from "@/shared/lib/text-typography";

import { Field } from "../ui/Field";
import { SelectFieldMixed } from "../ui/SelectFieldMixed";
import { pickUniform } from "../utils/pick-uniform";

import { NO_STAR_MAP_VALUE, starMapSourceOptions } from "./star-map-source-options";
import { TextTypographyFields } from "./TextTypographyFields";

import type { CoordinatesElement, StarMapElement } from "@/entities/project";

type CoordinatesFieldsMultiProps = {
  elements: CoordinatesElement[];
  starMapElements: StarMapElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const CoordinatesFieldsMulti = ({ elements, onConfigChange, starMapElements }: CoordinatesFieldsMultiProps) => {
  const patchAll = useCallback(
    (patch: Record<string, unknown>) => {
      for (const element of elements) {
        onConfigChange(element.id, patch);
      }
    },
    [onConfigChange, elements],
  );

  const sourceValues = new Set(elements.map((element) => element.config.starMapSourceElementId));

  const sourceValue =
    sourceValues.size === 1
      ? (elements[0]?.config.starMapSourceElementId ?? starMapElements[0]?.id ?? NO_STAR_MAP_VALUE)
      : null;

  const colorU = pickUniform(elements, (e) => e.config.color);
  const fontU = pickUniform(elements, (e) => e.config.fontFamily);
  const sizeU = pickUniform(elements, (e) => e.config.fontSize);
  const weightU = pickUniform(elements, (e) => e.config.fontWeight);
  const letterSpacingU = pickUniform(elements, (e) => resolveTextLetterSpacingPx(e.config.letterSpacing));
  const lineHeightU = pickUniform(elements, (e) => resolveTextLineHeight(e.config.lineHeight));
  const alignU = pickUniform(elements, (e) => e.config.align);
  const verticalAlignU = pickUniform(elements, (e) => resolveTextVerticalAlign(e.config.verticalAlign));

  const handleSourceChange = useCallback(
    (value: string) =>
      patchAll({
        starMapSourceElementId: value === NO_STAR_MAP_VALUE ? null : value,
      }),
    [patchAll],
  );

  const resolveRenderWeight = useCallback(
    (family: string) => snapGoogleFontWeight(family, weightU ?? elements[0]?.config.fontWeight),
    [elements, weightU],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label="Source">
        <SelectFieldMixed
          mixedLabel="Various"
          onChange={handleSourceChange}
          options={starMapSourceOptions(starMapElements)}
          value={sourceValue}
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
          fontWeight: weightU,
          letterSpacing: letterSpacingU,
          lineHeight: lineHeightU,
          verticalAlign: verticalAlignU,
        }}
      />
    </div>
  );
};
