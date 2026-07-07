import { type CoordinatesElement } from "@/entities/project";
import { formatCoordinatesLabel } from "@/shared/lib/format-coordinates";

import { TypographyTextPreview } from "./TypographyTextPreview";

export const CoordinatesPreview = ({ element, layoutZoom }: { element: CoordinatesElement; layoutZoom: number }) => {
  const label = formatCoordinatesLabel(element.config.lat, element.config.lon);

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
      lines={label.split("\n")}
      verticalAlign={element.config.verticalAlign}
    />
  );
};
