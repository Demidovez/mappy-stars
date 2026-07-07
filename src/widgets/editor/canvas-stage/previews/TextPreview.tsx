import { type TextElement } from "@/entities/project";

import { TypographyTextPreview } from "./TypographyTextPreview";

export const TextPreview = ({ element, layoutZoom }: { element: TextElement; layoutZoom: number }) => {
  return (
    <TypographyTextPreview
      align={element.config.align}
      color={element.config.color}
      fontFamily={element.config.fontFamily}
      fontSize={element.config.fontSize}
      fontWeight={element.config.fontWeight}
      layoutZoom={layoutZoom}
      letterSpacing={element.config.letterSpacing}
      lineHeight={element.config.lineHeight}
      lines={element.config.text.split("\n")}
      verticalAlign={element.config.verticalAlign}
    />
  );
};
