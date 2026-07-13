import { type DateElement, type EditorElement } from "@/entities/project";
import { formatStarMapDateTime, resolveDateSource } from "@/shared/lib/star-map-data-source";

import { TypographyTextPreview } from "./TypographyTextPreview";

export const DatePreview = ({
  element,
  elements,
  layoutZoom,
}: {
  element: DateElement;
  elements: readonly EditorElement[];
  layoutZoom: number;
}) => {
  const source = resolveDateSource(element, elements);

  const formattedDate = formatStarMapDateTime(source.date, element.config.format, source.time, {
    dateTimeSeparator: element.config.dateTimeSeparator ?? "space",
    showDate: element.config.showDate !== false,
    showTime: element.config.showTime !== false,
  });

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
      lines={formattedDate.split("\n")}
      verticalAlign={element.config.verticalAlign}
    />
  );
};
