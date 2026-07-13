import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import {
  resolveTextLetterSpacingPx,
  resolveTextLineHeight,
  resolveTextVerticalAlign,
} from "@/shared/lib/text-typography";

import { pickUniform } from "../utils/pick-uniform";

import { TextTypographyFields } from "./TextTypographyFields";

import type { TextLikeElement } from "../utils/text-like-elements";

type TextLikeTypographyFieldsMultiProps = {
  elements: readonly TextLikeElement[];
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

/** Shared typography controls for mixed Text, Date, and Coordinates multi-selection. */
export const TextLikeTypographyFieldsMulti = ({ elements, onConfigChange }: TextLikeTypographyFieldsMultiProps) => {
  const colorU = pickUniform(elements, (element) => element.config.color);
  const fontU = pickUniform(elements, (element) => element.config.fontFamily);
  const sizeU = pickUniform(elements, (element) => element.config.fontSize);
  const weightU = pickUniform(elements, (element) => element.config.fontWeight);
  const letterSpacingU = pickUniform(elements, (element) => resolveTextLetterSpacingPx(element.config.letterSpacing));
  const lineHeightU = pickUniform(elements, (element) => resolveTextLineHeight(element.config.lineHeight));
  const alignU = pickUniform(elements, (element) => element.config.align);
  const verticalAlignU = pickUniform(elements, (element) => resolveTextVerticalAlign(element.config.verticalAlign));

  const patchAll = useCallback(
    (patch: Record<string, unknown>) => {
      for (const element of elements) {
        onConfigChange(element.id, patch);
      }
    },
    [elements, onConfigChange],
  );

  const resolveRenderWeight = useCallback(
    (family: string) => snapGoogleFontWeight(family, weightU ?? elements[0]?.config.fontWeight),
    [elements, weightU],
  );

  return (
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
  );
};
