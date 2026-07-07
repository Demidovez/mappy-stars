import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import {
  resolveTextLetterSpacingPx,
  resolveTextLineHeight,
  resolveTextVerticalAlign,
} from "@/shared/lib/text-typography";
import { Input as ShadcnInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { pickUniform } from "../utils/pick-uniform";

import { TextTypographyFields } from "./TextTypographyFields";

import type { CoordinatesElement } from "@/entities/project";

type CoordinatesFieldsMultiProps = {
  elements: CoordinatesElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const CoordinatesFieldsMulti = ({ elements, onConfigChange }: CoordinatesFieldsMultiProps) => {
  const patchAll = useCallback(
    (patch: Record<string, unknown>) => {
      for (const element of elements) {
        onConfigChange(element.id, patch);
      }
    },
    [onConfigChange, elements],
  );

  const latU = pickUniform(elements, (e) => e.config.lat);
  const lonU = pickUniform(elements, (e) => e.config.lon);
  const colorU = pickUniform(elements, (e) => e.config.color);
  const fontU = pickUniform(elements, (e) => e.config.fontFamily);
  const sizeU = pickUniform(elements, (e) => e.config.fontSize);
  const weightU = pickUniform(elements, (e) => e.config.fontWeight);
  const letterSpacingU = pickUniform(elements, (e) => resolveTextLetterSpacingPx(e.config.letterSpacing));
  const lineHeightU = pickUniform(elements, (e) => resolveTextLineHeight(e.config.lineHeight));
  const alignU = pickUniform(elements, (e) => e.config.align);
  const verticalAlignU = pickUniform(elements, (e) => resolveTextVerticalAlign(e.config.verticalAlign));

  const handleLatChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ lat: Number(event.target.value) }),
    [patchAll],
  );

  const handleLonChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => patchAll({ lon: Number(event.target.value) }),
    [patchAll],
  );

  const resolveRenderWeight = useCallback(
    (family: string) => snapGoogleFontWeight(family, weightU ?? elements[0]?.config.fontWeight),
    [elements, weightU],
  );

  return (
    <div className="flex flex-col gap-3">
      <Field label="Latitude">
        <ShadcnInput
          onChange={handleLatChange}
          placeholder={latU === null ? "Various" : undefined}
          step="any"
          type="number"
          value={latU ?? ""}
        />
      </Field>

      <Field label="Longitude">
        <ShadcnInput
          onChange={handleLonChange}
          placeholder={lonU === null ? "Various" : undefined}
          step="any"
          type="number"
          value={lonU ?? ""}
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
