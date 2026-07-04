import { Loader2Icon } from "lucide-react";
import { useMemo } from "react";

import { type StarMapElement } from "@/entities/project";
import {
  getStarMapImage,
  normalizeStarMapConfig,
  type StarMapConfig,
  starMapGeometryConfigJson,
  starMapPreviewConfigJson,
} from "@/shared/api";
import { readGuestProjectToken } from "@/shared/lib/guest-project-token";
import { bakeStarMapSkeleton } from "@/shared/lib/star-map-bake";
import { cn } from "@/shared/lib/utils";

import { posterOverflowMaskStyle, starMapMapBounds } from "../utils/element-geometry";

import {
  computeCircleBoxPct,
  StarMapPreviewMapContent,
  StarMapPreviewRings,
  useStarMapPreviewSkeleton,
} from "./star-map-preview-helpers";

export const StarMapPreview = ({
  element,
  isAuthenticated,
  layoutZoom,
  posterWidth,
  posterHeight,
}: {
  element: StarMapElement;
  isAuthenticated: boolean;
  layoutZoom: number;
  posterHeight: number;
  posterWidth: number;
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

  const { skeletonSvg, isPreviewRefreshing } = useStarMapPreviewSkeleton(
    isAuthenticated,
    element.projectId,
    previewKey,
    geometryKey,
  );

  const bakedPreview = useMemo(() => {
    if (!skeletonSvg) {
      return null;
    }

    return bakeStarMapSkeleton(skeletonSvg, { ...normalized });
  }, [skeletonSvg, normalized]);

  // Guests render the saved star map via GET <img>; authorize it with the guest token
  // (from sessionStorage) since an <img> can't send the X-Guest-Token header.
  const guestToken = element.projectId && !isAuthenticated ? readGuestProjectToken(element.projectId) : null;

  const fallbackSrc =
    element.projectId && !isAuthenticated && guestToken
      ? getStarMapImage(element.projectId, previewKey, guestToken)
      : null;

  const isCircle = normalized.shape === "circle";
  const w = element.width;
  const h = element.height;
  const minSide = Math.min(w, h);
  const circleBoxPct = computeCircleBoxPct(isCircle, w, h, minSide);
  const mapBounds = starMapMapBounds(isCircle, element, w, h, minSide);

  const mapPosterMaskStyle = posterOverflowMaskStyle(
    layoutZoom,
    posterWidth,
    posterHeight,
    mapBounds.x,
    mapBounds.y,
    mapBounds.w,
    mapBounds.h,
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
          fallbackSrc={fallbackSrc}
          isPreviewRefreshing={isPreviewRefreshing}
          layoutZoom={layoutZoom}
        />
        {isPreviewRefreshing ? (
          <div aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <Loader2Icon aria-hidden className="size-10 animate-spin text-foreground motion-reduce:animate-none" />
          </div>
        ) : null}
      </div>
      <StarMapPreviewRings
        circleBoxPct={circleBoxPct}
        h={h}
        isCircle={isCircle}
        mapRingFrames={normalized.mapRingFrames}
        minSide={minSide}
        w={w}
      />
    </div>
  );
};
