import { useMemo } from "react";

export const StarMapPreviewMapContent = ({
  bakedPreview,
  isPreviewRefreshing,
  layoutZoom,
}: {
  bakedPreview: null | string;
  isPreviewRefreshing: boolean;
  layoutZoom: number;
}) => {
  // React 19 rewrites innerHTML whenever the `{__html}` wrapper object identity changes, even
  // for an identical string — and re-parsing the multi-MB baked map on every unrelated config
  // edit (e.g. frame offset spins) froze the UI. Keep the wrapper stable per baked string.
  const html = useMemo(() => (bakedPreview === null ? null : { __html: bakedPreview }), [bakedPreview]);

  if (html === null) {
    return null;
  }

  return (
    <div
      className="absolute inset-0 h-full w-full transition-[filter] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[filter] [&_svg]:block [&_svg]:h-full [&_svg]:w-full"
      dangerouslySetInnerHTML={html}
      style={{
        filter: isPreviewRefreshing ? `blur(${2 * layoutZoom}px)` : "none",
      }}
    />
  );
};
