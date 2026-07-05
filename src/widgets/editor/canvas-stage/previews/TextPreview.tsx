import { useMemo } from "react";

import { type TextElement } from "@/entities/project";
import { normalizeTextFontWeight } from "@/shared/lib/font-weight";
import { resolveTextLetterSpacingPx, resolveTextLineHeight } from "@/shared/lib/text-typography";

export const TextPreview = ({ element, layoutZoom }: { element: TextElement; layoutZoom: number }) => {
  const pad = 8 * layoutZoom;
  const align = element.config.align;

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

  return (
    <div
      className="h-full w-full"
      style={{
        color: element.config.color,
        fontFamily: element.config.fontFamily,
        fontSize: `${element.config.fontSize * layoutZoom}px`,
        fontWeight: normalizeTextFontWeight(element.config.fontWeight),
        letterSpacing: `${letterSpacing}px`,
        padding: `${pad}px`,
      }}
    >
      {lineRows.map(({ key, line }) => (
        <div
          className="w-full"
          key={key}
          style={
            align === "justify"
              ? { lineHeight, textAlign: "justify", textAlignLast: "justify" }
              : { lineHeight, textAlign: align }
          }
        >
          {line || "\u00A0"}
        </div>
      ))}
    </div>
  );
};
