import { Loader2Icon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { type StarMapElement } from "@/entities/project";
import {
  fetchStarMapPreview,
  getStarMapImage,
  normalizeStarMapConfig,
  type StarMapConfig,
  starMapGeometryConfigJson,
  starMapPreviewConfigJson,
} from "@/shared/api";
import { bakeStarMapSkeleton } from "@/shared/lib/star-map-bake";
import {
  sortStarMapRingsForDraw,
  starMapRingLineDash,
  starMapRingStrokeCenterRadius,
  starMapRingSvgViewBoxString,
} from "@/shared/lib/star-map-ring-geometry";
import { cn } from "@/shared/lib/utils";

import { STAR_MAP_PREVIEW_DEBOUNCE_MS } from "../utils/constants";
import { posterOverflowMaskStyle, starMapMapBounds, starMapRingCenter } from "../utils/element-geometry";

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
  const geoDate = normalized.date;
  const geoTime = normalized.time;
  const geoLat = normalized.lat;
  const geoLon = normalized.lon;
  const geoTimezone = normalized.timezone;
  const geoShape = normalized.shape;
  const geoLang = normalized.lang;

  const geometryKey = useMemo(
    () =>
      starMapGeometryConfigJson({
        date: geoDate,
        time: geoTime,
        lat: geoLat,
        lon: geoLon,
        timezone: geoTimezone,
        shape: geoShape,
        lang: geoLang,
      } as StarMapConfig),
    [geoDate, geoTime, geoLat, geoLon, geoTimezone, geoShape, geoLang],
  );

  const [skeletonSvg, setSkeletonSvg] = useState<null | string>(null);
  const [isPreviewRefreshing, setIsPreviewRefreshing] = useState(false);

  const bakedPreview = useMemo(() => {
    if (!skeletonSvg) {
      return null;
    }

    return bakeStarMapSkeleton(skeletonSvg, { ...normalized } as Record<string, unknown>);
  }, [skeletonSvg, normalized]);

  const fallbackSrc = element.projectId && !isAuthenticated ? getStarMapImage(element.projectId, previewKey) : null;

  useEffect(() => {
    const projectId = element.projectId;

    if (!isAuthenticated || !projectId) {
      if (skeletonSvg) {
        queueMicrotask(() => setSkeletonSvg(null));
      }

      queueMicrotask(() => setIsPreviewRefreshing(false));

      return;
    }

    // Blur the previous baked preview while debouncing + fetching; keep old SVG until the new one arrives.
    setIsPreviewRefreshing(true);

    const ac = new AbortController();

    const debounceTimer = window.setTimeout(() => {
      const loadPreview = async () => {
        try {
          const raw = await fetchStarMapPreview(projectId, previewKey, {
            signal: ac.signal,
            clientBake: true,
          });

          if (ac.signal.aborted) {
            return;
          }

          setSkeletonSvg(raw);
        } catch {
          if (!ac.signal.aborted) {
            setSkeletonSvg(null);
          }
        } finally {
          if (!ac.signal.aborted) {
            setIsPreviewRefreshing(false);
          }
        }
      };

      void loadPreview();
    }, STAR_MAP_PREVIEW_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(debounceTimer);
      ac.abort();
    };
    // Intentionally omit previewKey from deps: refetch only when geometry changes. `previewKey` here is the value from the same render as `geometryKey`, so the POST body matches current editor state when geometry updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
  }, [isAuthenticated, element.projectId, geometryKey]);

  const imageSrc = bakedPreview ?? fallbackSrc;
  const isCircle = normalized.shape === "circle";
  const w = element.width;
  const h = element.height;
  const minSide = Math.min(w, h);

  const ringsSorted = useMemo(
    () => sortStarMapRingsForDraw(w, h, normalized.mapRingFrames),
    [w, h, normalized.mapRingFrames],
  );

  /** Inscribed square (circle mode): `rounded-full` on a non-square box is a stadium, not a circle. */
  const circleBoxPct =
    isCircle && w > 0 && h > 0
      ? {
          left: `${((w - minSide) / (2 * w)) * 100}%`,
          top: `${((h - minSide) / (2 * h)) * 100}%`,
          width: `${(minSide / w) * 100}%`,
          height: `${(minSide / h) * 100}%`,
        }
      : null;

  const ringViewBox = useMemo(
    () => starMapRingSvgViewBoxString(isCircle ? "circle" : "rect", w, h, minSide, normalized.mapRingFrames),
    [isCircle, w, h, minSide, normalized.mapRingFrames],
  );

  const { cx: ringCx, cy: ringCy } = starMapRingCenter(isCircle, w, h, minSide);
  const mapBounds = starMapMapBounds(isCircle, element, w, h, minSide);

  /** Poster fade mask applies only to the clipped map (not ring SVG), so rings can extend past the layer without being masked away. */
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
        {imageSrc && (
          <div
            className="absolute inset-0 w-full h-full transition-[filter] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[filter] [&_svg]:h-full [&_svg]:w-full [&_svg]:block"
            dangerouslySetInnerHTML={{ __html: imageSrc }}
            style={{
              filter: isPreviewRefreshing ? `blur(${2 * layoutZoom}px)` : "none",
            }}
          />
        )}
        {isPreviewRefreshing ? (
          <div aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <Loader2Icon aria-hidden className="size-10 animate-spin text-foreground motion-reduce:animate-none" />
          </div>
        ) : null}
      </div>
      {ringsSorted.length > 0 ? (
        <svg
          aria-hidden
          className="pointer-events-none absolute z-2"
          overflow="visible"
          preserveAspectRatio="xMidYMid meet"
          style={{
            overflow: "visible",
            ...(isCircle && circleBoxPct !== null ? circleBoxPct : { inset: 0, width: "100%", height: "100%" }),
          }}
          viewBox={ringViewBox}
        >
          {ringsSorted.map((ring) => {
            const r = starMapRingStrokeCenterRadius(w, h, ring.inset, ring.strokeWidth);
            const dash = starMapRingLineDash(ring.lineStyle, ring.strokeWidth);

            return (
              <circle
                cx={ringCx}
                cy={ringCy}
                fill="none"
                key={ring.id}
                r={Math.max(0, r)}
                stroke={ring.color}
                strokeWidth={ring.strokeWidth}
                {...dash}
              />
            );
          })}
        </svg>
      ) : null}
    </div>
  );
};
