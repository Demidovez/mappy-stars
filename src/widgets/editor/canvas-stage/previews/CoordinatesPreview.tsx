import { type CoordinatesElement } from "@/entities/project";
import { formatCoordinatesLabel } from "@/shared/lib/format-coordinates";
import { cssFontFaceFamily, cssFontFamilyValue } from "@/shared/lib/google-fonts/css-font-family";
import { type StableGoogleFontRender } from "@/shared/lib/google-fonts/ensure-google-font-render-ready";
import { useStableGoogleFontRender } from "@/shared/lib/google-fonts/use-stable-google-font-render";
import { cn } from "@/shared/lib/utils";

export const CoordinatesPreview = ({ element, layoutZoom }: { element: CoordinatesElement; layoutZoom: number }) => {
  const pad = 8 * layoutZoom;
  const label = formatCoordinatesLabel(element.config.lat, element.config.lon);

  const {
    fontFamily: displayFontFamily,
    hideUntilFirstSettle,
    isSettling,
  }: StableGoogleFontRender = useStableGoogleFontRender(element.config.fontFamily);

  const paintFontFamily = isSettling ? cssFontFaceFamily(displayFontFamily) : cssFontFamilyValue(displayFontFamily);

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
        fontFamily: paintFontFamily,
        fontSize: `${element.config.fontSize * layoutZoom}px`,
        opacity: hideUntilFirstSettle ? 0 : 1,
        textAlign: element.config.align,
        padding: `${pad}px`,
      }}
    >
      {label}
    </div>
  );
};
