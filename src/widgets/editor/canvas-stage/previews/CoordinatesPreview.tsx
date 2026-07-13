import { type CoordinatesElement, type EditorElement } from "@/entities/project";
import { formatCoordinatesDisplayLines } from "@/shared/lib/format-coordinates";
import { resolveCoordinatesLocationDescription, resolveCoordinatesSource } from "@/shared/lib/star-map-data-source";

import { TypographyTextPreview } from "./TypographyTextPreview";

export const CoordinatesPreview = ({
  element,
  elements,
  layoutZoom,
}: {
  element: CoordinatesElement;
  elements: readonly EditorElement[];
  layoutZoom: number;
}) => {
  const source = resolveCoordinatesSource(element, elements);

  const lines = formatCoordinatesDisplayLines(
    source.lat,
    source.lon,
    element.config.format ?? "decimal",
    resolveCoordinatesLocationDescription(element, elements),
    element.config.locationSeparator,
    element.config.showLocation,
    element.config.showCoordinates,
  );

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
      lines={lines}
      verticalAlign={element.config.verticalAlign}
    />
  );
};
