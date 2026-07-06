import { type CoordinatesElement } from "@/entities/project";
import { formatCoordinatesLabel } from "@/shared/lib/format-coordinates";
import { useGoogleFontForRender } from "@/shared/lib/google-fonts/use-google-font-loader";
import { cn } from "@/shared/lib/utils";

export const CoordinatesPreview = ({ element, layoutZoom }: { element: CoordinatesElement; layoutZoom: number }) => {
  const pad = 8 * layoutZoom;
  const label = formatCoordinatesLabel(element.config.lat, element.config.lon);

  useGoogleFontForRender(element.config.fontFamily);

  return (
    <div
      className={cn(
        "w-full h-full flex whitespace-pre-wrap",
        element.config.align === "left"
          ? "items-start justify-start"
          : element.config.align === "right"
            ? "items-start justify-end"
            : "items-start justify-center",
      )}
      style={{
        color: element.config.color,
        fontFamily: element.config.fontFamily,
        fontSize: `${element.config.fontSize * layoutZoom}px`,
        textAlign: element.config.align,
        padding: `${pad}px`,
      }}
    >
      {label}
    </div>
  );
};
