import { type DateElement } from "@/entities/project";
import { cssFontFaceFamily, cssFontFamilyValue } from "@/shared/lib/google-fonts/css-font-family";
import { type StableGoogleFontRender } from "@/shared/lib/google-fonts/ensure-google-font-render-ready";
import { snapGoogleFontWeight } from "@/shared/lib/google-fonts/font-weights";
import { useStableGoogleFontRender } from "@/shared/lib/google-fonts/use-stable-google-font-render";

export const DatePreview = ({ element, layoutZoom }: { element: DateElement; layoutZoom: number }) => {
  const pad = 8 * layoutZoom;
  const targetFontWeight = snapGoogleFontWeight(element.config.fontFamily, element.config.fontWeight);

  const {
    fontFamily: displayFontFamily,
    fontWeight,
    hideUntilFirstSettle,
    isSettling,
  }: StableGoogleFontRender = useStableGoogleFontRender(element.config.fontFamily, targetFontWeight);

  const paintFontFamily = isSettling ? cssFontFaceFamily(displayFontFamily) : cssFontFamilyValue(displayFontFamily);

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    dateStyle: element.config.format === "numeric" ? undefined : element.config.format === "short" ? undefined : "long",
    month: element.config.format === "short" ? "short" : undefined,
    day: element.config.format === "short" ? "numeric" : undefined,
    year: element.config.format === "short" ? "numeric" : undefined,
  }).format(new Date(element.config.date));

  const containerStyle = {
    color: element.config.color,
    fontFamily: paintFontFamily,
    fontSize: `${element.config.fontSize * layoutZoom}px`,
    fontWeight,
    opacity: hideUntilFirstSettle ? 0 : 1,
    padding: `${pad}px`,
    textAlign: "center" as const,
  };

  return (
    <div className="flex h-full w-full items-start justify-center" style={containerStyle}>
      {formattedDate}
    </div>
  );
};
