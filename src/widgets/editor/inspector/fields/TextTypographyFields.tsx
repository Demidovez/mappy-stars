import { useCallback } from "react";

import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import {
  resolveTextLetterSpacingPx,
  resolveTextLineHeight,
  resolveTextVerticalAlign,
} from "@/shared/lib/text-typography";
import { CmBackedPosterPxInput, ColorInput, LineHeightPercentInput } from "@/shared/ui";

import { Field } from "../ui/Field";
import { FontFamilyCombobox } from "../ui/FontFamilyCombobox";
import { FontWeightSelect } from "../ui/FontWeightSelect";
import { useInspectorColorPickerSession } from "../ui/InspectorColorPickerSessionProvider";
import { TextAlignField } from "../ui/TextAlignField";
import { TextVerticalAlignField } from "../ui/TextVerticalAlignField";

import type { TextAlign, TextVerticalAlign } from "@/entities/project";

export type TextTypographyFieldValues = {
  align: null | TextAlign;
  color: string;
  fontFamily: null | string;
  fontSize: null | number;
  fontWeight?: null | number;
  letterSpacing?: null | number;
  lineHeight?: null | number;
  verticalAlign?: null | TextVerticalAlign;
};

type TextTypographyFieldsProps = {
  values: TextTypographyFieldValues;
  fontFamiliesForWeight?: string[];
  onPatch: (patch: Record<string, unknown>) => void;
  onBlur?: () => void;
  resolveRenderWeight?: (fontFamily: string) => number;
};

export const TextTypographyFields = ({
  fontFamiliesForWeight,
  onBlur,
  onPatch,
  resolveRenderWeight,
  values,
}: TextTypographyFieldsProps) => {
  const colorPickerSessionProps = useInspectorColorPickerSession();
  const mixed = "Various";
  const handleColorChange = useCallback((next: string) => onPatch({ color: next }), [onPatch]);

  const handleFontFamilyChange = useCallback(
    (fontFamily: string) => {
      const fontWeight = resolveRenderWeight
        ? resolveRenderWeight(fontFamily)
        : snapGoogleFontWeight(fontFamily, values.fontWeight ?? undefined);

      onPatch({ fontFamily, fontWeight });
    },
    [onPatch, resolveRenderWeight, values.fontWeight],
  );

  const handleFontWeightChange = useCallback((fontWeight: number) => onPatch({ fontWeight }), [onPatch]);
  const handleFontSizePxChange = useCallback((nextPx: number) => onPatch({ fontSize: Math.max(1, nextPx) }), [onPatch]);

  const handleFontSizeKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (values.fontSize === null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => values.fontSize ?? 1,
        applyPx: (nextPx) => onPatch({ fontSize: Math.max(1, nextPx) }),
        minPx: 1,
      });
    },
    [onPatch, values.fontSize],
  );

  const handleAlignChange = useCallback((align: TextAlign) => onPatch({ align }), [onPatch]);

  const handleVerticalAlignChange = useCallback(
    (verticalAlign: TextVerticalAlign) => onPatch({ verticalAlign }),
    [onPatch],
  );

  const handleLetterSpacingPxChange = useCallback((nextPx: number) => onPatch({ letterSpacing: nextPx }), [onPatch]);

  const handleLetterSpacingKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (values.letterSpacing === null) {
        return;
      }

      return handlePosterRoundedPxArrowKey(event, {
        readPx: () => resolveTextLetterSpacingPx(values.letterSpacing ?? undefined),
        applyPx: (nextPx) => onPatch({ letterSpacing: nextPx }),
      });
    },
    [onPatch, values.letterSpacing],
  );

  const handleLineHeightChange = useCallback((lineHeight: number) => onPatch({ lineHeight }), [onPatch]);

  return (
    <>
      <Field label="Text color">
        <ColorInput {...colorPickerSessionProps} onChange={handleColorChange} value={values.color} />
      </Field>

      <Field label="Font family">
        <FontFamilyCombobox
          mixedPlaceholder={values.fontFamily === null ? mixed : undefined}
          onBlur={onBlur}
          onChange={handleFontFamilyChange}
          resolveRenderWeight={resolveRenderWeight}
          value={values.fontFamily}
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Font weight">
          <FontWeightSelect
            fontFamilies={fontFamiliesForWeight}
            fontFamily={values.fontFamily}
            mixedPlaceholder={values.fontWeight === null ? mixed : undefined}
            onChange={handleFontWeightChange}
            value={values.fontWeight}
          />
        </Field>

        <Field label="Font size (cm)">
          <CmBackedPosterPxInput
            mixedPlaceholder={values.fontSize === null ? mixed : undefined}
            onKeyDown={handleFontSizeKeyDown}
            onPxChange={handleFontSizePxChange}
            px={values.fontSize}
            pxRounding="font"
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Letter spacing (cm)">
          <CmBackedPosterPxInput
            mixedPlaceholder={values.letterSpacing === null ? mixed : undefined}
            onKeyDown={handleLetterSpacingKeyDown}
            onPxChange={handleLetterSpacingPxChange}
            px={values.letterSpacing ?? null}
            pxRounding="font"
          />
        </Field>

        <Field label="Line height (%)">
          <LineHeightPercentInput
            lineHeight={values.lineHeight === null ? undefined : values.lineHeight}
            mixedPlaceholder={values.lineHeight === null ? mixed : undefined}
            onLineHeightChange={handleLineHeightChange}
          />
        </Field>
      </div>

      <Field label="Horizontal alignment">
        <TextAlignField onChange={handleAlignChange} value={values.align} />
      </Field>

      <Field label="Vertical alignment">
        <TextVerticalAlignField onChange={handleVerticalAlignChange} value={values.verticalAlign ?? null} />
      </Field>
    </>
  );
};

export function singleTypographyValues(config: {
  color: string;
  fontFamily: string;
  fontSize: number;
  align?: TextAlign;
  fontWeight?: number;
  letterSpacing?: number;
  lineHeight?: number;
  verticalAlign?: TextVerticalAlign;
}): TextTypographyFieldValues {
  return {
    align: config.align ?? "center",
    color: config.color,
    fontFamily: config.fontFamily,
    fontSize: config.fontSize,
    fontWeight: config.fontWeight,
    letterSpacing: resolveTextLetterSpacingPx(config.letterSpacing),
    lineHeight: resolveTextLineHeight(config.lineHeight),
    verticalAlign: resolveTextVerticalAlign(config.verticalAlign),
  };
}
