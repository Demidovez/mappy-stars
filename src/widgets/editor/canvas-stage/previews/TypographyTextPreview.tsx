import { useMemo } from "react";

import { normalizeTextFontWeight } from "@/shared/lib/font-weight";
import { cssFontFaceFamily, cssFontFamilyValue } from "@/shared/lib/google-fonts/css-font-family";
import { type StableGoogleFontRender } from "@/shared/lib/google-fonts/ensure-google-font-render-ready";
import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { useStableGoogleFontRender } from "@/shared/lib/google-fonts/use-stable-google-font-render";
import {
  resolveTextLetterSpacingPx,
  resolveTextLineHeight,
  resolveTextVerticalAlign,
  textVerticalAlignToFlexJustify,
} from "@/shared/lib/text-typography";

import type { TextAlign, TextVerticalAlign } from "@/entities/project";

type TypographyTextPreviewProps = {
  align: TextAlign;
  color: string;
  fontFamily: string;
  fontSize: number;
  layoutZoom: number;
  lines: readonly string[];
  fontWeight?: number;
  letterSpacing?: number;
  lineHeight?: number;
  verticalAlign?: TextVerticalAlign;
};

export const TypographyTextPreview = ({
  align,
  color,
  fontFamily,
  fontSize,
  fontWeight,
  layoutZoom,
  letterSpacing,
  lineHeight: lineHeightConfig,
  lines,
  verticalAlign,
}: TypographyTextPreviewProps) => {
  const pad = 8 * layoutZoom;
  const resolvedVerticalAlign = resolveTextVerticalAlign(verticalAlign);
  const targetFontWeight = snapGoogleFontWeight(fontFamily, normalizeTextFontWeight(fontWeight));

  const {
    fontFamily: displayFontFamily,
    fontWeight: displayFontWeight,
    hideUntilFirstSettle,
    isSettling,
  }: StableGoogleFontRender = useStableGoogleFontRender(fontFamily, targetFontWeight);

  const paintFontFamily = isSettling ? cssFontFaceFamily(displayFontFamily) : cssFontFamilyValue(displayFontFamily);

  const lineRows = useMemo(() => {
    const seen = new Map<string, number>();

    return lines.map((line) => {
      const occurrence = seen.get(line) ?? 0;

      seen.set(line, occurrence + 1);

      return {
        key: occurrence === 0 ? line : `${line}#${occurrence}`,
        line,
      };
    });
  }, [lines]);

  const resolvedLetterSpacing = resolveTextLetterSpacingPx(letterSpacing) * layoutZoom;
  const lineHeight = resolveTextLineHeight(lineHeightConfig);

  const lineRowStyle = useMemo(() => {
    if (align === "justify") {
      return { lineHeight, textAlign: "justify" as const, textAlignLast: "justify" as const };
    }

    return { lineHeight, textAlign: align };
  }, [align, lineHeight]);

  return (
    <div
      className="flex h-full w-full flex-col"
      style={{
        color,
        fontFamily: paintFontFamily,
        fontSize: `${fontSize * layoutZoom}px`,
        fontWeight: displayFontWeight,
        justifyContent: textVerticalAlignToFlexJustify(resolvedVerticalAlign),
        letterSpacing: `${resolvedLetterSpacing}px`,
        opacity: hideUntilFirstSettle ? 0 : 1,
        padding: `${pad}px`,
      }}
    >
      {lineRows.map(({ key, line }) => (
        <div className="w-full" key={key} style={lineRowStyle}>
          {line || "\u00A0"}
        </div>
      ))}
    </div>
  );
};
