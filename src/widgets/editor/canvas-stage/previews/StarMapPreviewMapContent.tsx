export const StarMapPreviewMapContent = ({
  bakedPreview,
  isPreviewRefreshing,
  layoutZoom,
}: {
  bakedPreview: null | string;
  isPreviewRefreshing: boolean;
  layoutZoom: number;
}) => {
  if (!bakedPreview) {
    return null;
  }

  return (
    <div
      className="absolute inset-0 h-full w-full transition-[filter] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[filter] [&_svg]:block [&_svg]:h-full [&_svg]:w-full"
      dangerouslySetInnerHTML={{ __html: bakedPreview }}
      style={{
        filter: isPreviewRefreshing ? `blur(${2 * layoutZoom}px)` : "none",
      }}
    />
  );
};
