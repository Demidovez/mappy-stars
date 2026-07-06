import { useMemo } from "react";

import { type TextElement } from "@/entities/project";
import { normalizeTextFontWeight } from "@/shared/lib/font-weight";
import { useGoogleFontForRender } from "@/shared/lib/google-fonts/use-google-font-loader";
import { resolveTextLetterSpacingPx, resolveTextLineHeight } from "@/shared/lib/text-typography";

export const TextPreview = ({ element, layoutZoom }: { element: TextElement; layoutZoom: number }) => {
  const pad = 8 * layoutZoom;
  const align = element.config.align;
  const fontWeight = normalizeTextFontWeight(element.config.fontWeight);

  useGoogleFontForRender(element.config.fontFamily, fontWeight);

  const lineRows = useMemo(() => {
    const seen = new Map<string, number>();

    return element.config.text.split("\n").map((line) => {
      const occurrence = seen.get(line) ?? 0;

      seen.set(line, occurrence + 1);

      return {
        key: occurrence === 0 ? line : `${line}#${occurrence}`,
        line,
      };
    });
  }, [element.config.text]);

  const letterSpacing = resolveTextLetterSpacingPx(element.config.letterSpacing) * layoutZoom;
  const lineHeight = resolveTextLineHeight(element.config.lineHeight);

  const lineRowStyle = useMemo(() => {
    if (align === "justify") {
      return { lineHeight, textAlign: "justify" as const, textAlignLast: "justify" as const };
    }

    return { lineHeight, textAlign: align };
  }, [align, lineHeight]);

  return (
    <div
      className="h-full w-full"
      style={{
        color: element.config.color,
        fontFamily: element.config.fontFamily,
        fontSize: `${element.config.fontSize * layoutZoom}px`,
        fontWeight,
        letterSpacing: `${letterSpacing}px`,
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
