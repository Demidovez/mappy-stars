import { Loader2Icon } from "lucide-react";
import { useMemo } from "react";

import { type StarMapElement } from "@/entities/project";
import {
  normalizeStarMapConfig,
  type StarMapConfig,
  starMapGeometryConfigJson,
  starMapPreviewConfigJson,
} from "@/shared/api";
import { starMapPreviewLoaderColor } from "@/shared/lib/color";
import { readGuestProjectToken } from "@/shared/lib/guest-project-token";
import { bakeStarMapSkeleton } from "@/shared/lib/star-map-bake";
import { starMapFrameOutset } from "@/shared/lib/star-map-frame/build-star-map-frame-spec";
import { cn } from "@/shared/lib/utils";

import { posterOverflowMaskStyle, starMapMapBounds } from "../utils/element-geometry";

import { computeCircleBoxPct } from "./star-map-preview-helpers";
import { StarMapFramePreview } from "./StarMapFramePreview";
import { StarMapPreviewMapContent } from "./StarMapPreviewMapContent";
import { useStarMapPreviewSkeleton } from "./useStarMapPreviewSkeleton";

export const StarMapPreview = ({
  element,
  guestToken = null,
  isAuthenticated,
  layoutZoom,
  posterWidth,
  posterHeight,
  projectId,
}: {
  element: StarMapElement;
  isAuthenticated: boolean;
  layoutZoom: number;
  posterHeight: number;
  posterWidth: number;
  projectId: string;
  guestToken?: null | string;
}) => {
  const normalized = useMemo(() => normalizeStarMapConfig(element.config), [element.config]);
  const previewKey = useMemo(() => starMapPreviewConfigJson(normalized), [normalized]);

  const geometryKey = useMemo(
    () =>
      starMapGeometryConfigJson({
        date: normalized.date,
        time: normalized.time,
        lat: normalized.lat,
        lon: normalized.lon,
        timezone: normalized.timezone,
        shape: normalized.shape,
        lang: normalized.lang,
      } as StarMapConfig),
    [
      normalized.date,
      normalized.time,
      normalized.lat,
      normalized.lon,
      normalized.timezone,
      normalized.shape,
      normalized.lang,
    ],
  );

  const resolvedGuestToken = !isAuthenticated && projectId ? (guestToken ?? readGuestProjectToken(projectId)) : null;

  const { skeletonSvg, isPreviewRefreshing } = useStarMapPreviewSkeleton(
    isAuthenticated,
    projectId,
    previewKey,
    geometryKey,
    resolvedGuestToken,
  );

  // Keyed on previewKey (the frame-stripped config JSON), NOT on `normalized`: baking parses
  // the whole skeleton SVG via DOMParser, and frame edits (offset drags, arrow-key spins) must
  // not re-run it — they only move the overlay.
  const bakedPreview = useMemo(() => {
    if (!skeletonSvg) {
      return null;
    }

    return bakeStarMapSkeleton(skeletonSvg, JSON.parse(previewKey) as Record<string, unknown>);
  }, [skeletonSvg, previewKey]);

  const isCircle = normalized.shape === "circle";
  const w = element.width;
  const h = element.height;
  const minSide = Math.min(w, h);
  const circleBoxPct = computeCircleBoxPct(isCircle, w, h, minSide);
  const mapBounds = starMapMapBounds(isCircle, element, w, h, minSide);

  const loaderColor = useMemo(
    () => starMapPreviewLoaderColor(normalized.backgroundColor),
    [normalized.backgroundColor],
  );

  const mapPosterMaskStyle = posterOverflowMaskStyle(
    layoutZoom,
    posterWidth,
    posterHeight,
    mapBounds.x,
    mapBounds.y,
    mapBounds.w,
    mapBounds.h,
  );

  // The frame overlay spans the element box expanded by the frame outset (outward offsets draw
  // past the box), so its overflow mask uses those expanded bounds — the mask image is sized to
  // the styled overlay, and anything outside it would be fully masked away.
  const frameOutset = normalized.frame ? starMapFrameOutset(normalized.frame, w, h) : 0;

  const framePosterMaskStyle = posterOverflowMaskStyle(
    layoutZoom,
    posterWidth,
    posterHeight,
    element.x - frameOutset,
    element.y - frameOutset,
    w + 2 * frameOutset,
    h + 2 * frameOutset,
  );

  return (
    <div className="relative h-full w-full overflow-visible">
      <div
        className={cn("absolute overflow-hidden", isCircle ? "rounded-full" : "inset-0 rounded-none")}
        style={{
          backgroundColor: normalized.backgroundColor,
          borderWidth: layoutZoom,
          borderStyle: "solid",
          borderColor: "rgba(255, 255, 255, 0.1)",
          ...(isCircle && circleBoxPct !== null ? circleBoxPct : { inset: 0 }),
          ...mapPosterMaskStyle,
        }}
      >
        <StarMapPreviewMapContent
          bakedPreview={bakedPreview}
          isPreviewRefreshing={isPreviewRefreshing}
          layoutZoom={layoutZoom}
        />
        {isPreviewRefreshing ? (
          <div aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <Loader2Icon
              aria-hidden
              className="size-12 animate-spin motion-reduce:animate-none"
              style={{ color: loaderColor }}
            />
          </div>
        ) : null}
      </div>
      <StarMapFramePreview
        elementHeight={h}
        elementWidth={w}
        frame={normalized.frame}
        maskStyle={framePosterMaskStyle}
        shape={normalized.shape}
      />
    </div>
  );
};
