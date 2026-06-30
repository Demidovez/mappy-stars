import { ALIGN_GUIDE_COLOR, POSTER_CENTER_GUIDE_COLOR } from "./utils/constants";
import { type AlignmentGuides } from "./utils/types";

export const AlignmentGuidesOverlay = ({
  guides,
  posterHeight,
  posterWidth,
  effectiveScale,
}: {
  effectiveScale: number;
  guides: AlignmentGuides | null;
  posterHeight: number;
  posterWidth: number;
}) => {
  if (!guides || (guides.verticalX === null && guides.horizontalY === null)) {
    return null;
  }

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-15">
      {guides.verticalX !== null ? (
        <div
          className="absolute top-0"
          style={{
            left: guides.verticalX * effectiveScale,
            width: 1,
            height: posterHeight * effectiveScale,
            backgroundColor:
              Math.abs(guides.verticalX - posterWidth / 2) < 1e-3 ? POSTER_CENTER_GUIDE_COLOR : ALIGN_GUIDE_COLOR,
            boxShadow: "0 0 0 0.5px rgba(255,255,255,0.35)",
          }}
        />
      ) : null}
      {guides.horizontalY !== null ? (
        <div
          className="absolute left-0"
          style={{
            top: guides.horizontalY * effectiveScale,
            height: 1,
            width: posterWidth * effectiveScale,
            backgroundColor: ALIGN_GUIDE_COLOR,
            boxShadow: "0 0 0 0.5px rgba(255,255,255,0.35)",
          }}
        />
      ) : null}
    </div>
  );
};
