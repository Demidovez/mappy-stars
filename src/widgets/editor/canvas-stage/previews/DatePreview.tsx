import { type DateElement } from "@/entities/project";

import { TypographyTextPreview } from "./TypographyTextPreview";

export const DatePreview = ({ element, layoutZoom }: { element: DateElement; layoutZoom: number }) => {
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    dateStyle: element.config.format === "numeric" ? undefined : element.config.format === "short" ? undefined : "long",
    month: element.config.format === "short" ? "short" : undefined,
    day: element.config.format === "short" ? "numeric" : undefined,
    year: element.config.format === "short" ? "numeric" : undefined,
  }).format(new Date(element.config.date));

  return (
    <TypographyTextPreview
      align={element.config.align ?? "center"}
      color={element.config.color}
      fontFamily={element.config.fontFamily}
      fontSize={element.config.fontSize}
      fontWeight={element.config.fontWeight}
      layoutZoom={layoutZoom}
      letterSpacing={element.config.letterSpacing}
      lineHeight={element.config.lineHeight}
      lines={[formattedDate]}
      verticalAlign={element.config.verticalAlign}
    />
  );
};
