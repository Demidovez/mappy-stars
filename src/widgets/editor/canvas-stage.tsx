import { Loader2Icon, RotateCcwIcon } from "lucide-react";
import {
  useMemo,
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";

import {
  type DateElement,
  type DividerElement,
  type EditorElement,
  type EditorProject,
  type StarMapElement,
  type TextElement,
} from "@/entities/project";
import {
  fetchStarMapPreview,
  getStarMapImage,
  normalizeStarMapConfig,
} from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n/use-locale";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/shadcn/button";

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 8;
const ZOOM_WHEEL_SENSITIVITY = 0.002;
const VIEWPORT_PADDING = 48;
const ZOOM_BASELINE_EPSILON = 0.001;
/** Mask alpha outside the poster (inside = 1). */
const OUTSIDE_POSTER_MASK_ALPHA = 0.2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function computeFitFromViewportRect(
  rect: DOMRectReadOnly,
  posterWidth: number,
  posterHeight: number,
): { zoom: number; panX: number; panY: number } {
  const zw = (rect.width - VIEWPORT_PADDING) / posterWidth;
  const zh = (rect.height - VIEWPORT_PADDING) / posterHeight;
  const nextZoom = clamp(Math.min(zw, zh), MIN_ZOOM, MAX_ZOOM);
  return {
    zoom: nextZoom,
    panX: (rect.width - posterWidth * nextZoom) / 2,
    panY: (rect.height - posterHeight * nextZoom) / 2,
  };
}

function spaceKeyActivatesCanvasPan(
  target: EventTarget | null,
  canvasRoot: HTMLElement | null,
): boolean {
  if (!target || !(target instanceof HTMLElement)) {
    return false;
  }
  if (target.closest("input, textarea, select, [contenteditable='true']")) {
    return false;
  }
  if (!canvasRoot || !canvasRoot.contains(target)) {
    return false;
  }
  return true;
}

/**
 * Fades element chrome + content to 50% opacity where it extends past the poster
 * (layout coordinates: poster is 0..posterW x 0..posterH in poster space; sizes use layoutZoom).
 */
function posterOverflowMaskStyle(
  layoutZoom: number,
  posterWidth: number,
  posterHeight: number,
  elementX: number,
  elementY: number,
  elementWidth: number,
  elementHeight: number,
): CSSProperties {
  const el = elementX * layoutZoom;
  const et = elementY * layoutZoom;
  const ew = elementWidth * layoutZoom;
  const eh = elementHeight * layoutZoom;
  const W = posterWidth * layoutZoom;
  const H = posterHeight * layoutZoom;

  const x1 = Math.max(0, el);
  const y1 = Math.max(0, et);
  const x2 = Math.min(W, el + ew);
  const y2 = Math.min(H, et + eh);
  const iw = x2 - x1;
  const ih = y2 - y1;

  const clipLeft = x1 - el;
  const clipTop = y1 - et;

  const innerRect =
    iw > 0 && ih > 0
      ? `<rect x="${clipLeft}" y="${clipTop}" width="${iw}" height="${ih}" fill="white" fill-opacity="1"/>`
      : "";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ew}" height="${eh}"><rect width="100%" height="100%" fill="white" fill-opacity="${OUTSIDE_POSTER_MASK_ALPHA}"/>${innerRect}</svg>`;
  const href = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;

  return {
    WebkitMaskImage: href,
    maskImage: href,
    WebkitMaskSize: "100% 100%",
    maskSize: "100% 100%",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "0 0",
    maskPosition: "0 0",
  };
}

interface DragState {
  elementId: string;
  offsetX: number;
  offsetY: number;
}

interface ViewportPanDrag {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startPanX: number;
  startPanY: number;
}

interface CanvasStageProps {
  project: EditorProject;
  selectedElementId: string | null;
  accessToken: string | null;
  onSelect: (elementId: string | null) => void;
  onMove: (elementId: string, x: number, y: number) => void;
}

export function CanvasStage({
  project,
  selectedElementId,
  accessToken,
  onSelect,
  onMove,
}: CanvasStageProps) {
  const { t } = useLocale();
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef({ zoom: 1, panX: 0, panY: 0 });
  const panDragRef = useRef<ViewportPanDrag | null>(null);
  const fittedForRef = useRef<string | null>(null);

  const [zoom, setZoom] = useState(1);
  const [baselineZoom, setBaselineZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [viewportPanPointerId, setViewportPanPointerId] = useState<
    number | null
  >(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  useLayoutEffect(() => {
    viewRef.current = { zoom, panX, panY };
  }, [zoom, panX, panY]);

  const sortedElements = useMemo(
    () =>
      [...project.elements].sort(
        (left, right) => left.layerOrder - right.layerOrder,
      ),
    [project.elements],
  );

  const clientToPoster = (
    clientX: number,
    clientY: number,
    viewportRect: DOMRect,
    z: number,
    px: number,
    py: number,
  ) => {
    const x = (clientX - viewportRect.left - px) / z;
    const y = (clientY - viewportRect.top - py) / z;
    return { x, y };
  };

  useLayoutEffect(() => {
    fittedForRef.current = null;
  }, [project.id, project.posterWidth, project.posterHeight]);

  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) {
      return;
    }

    const fitKey = `${project.id}:${project.posterWidth}x${project.posterHeight}`;

    const tryFit = () => {
      if (fittedForRef.current === fitKey) {
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) {
        return;
      }
      const next = computeFitFromViewportRect(
        r,
        project.posterWidth,
        project.posterHeight,
      );
      fittedForRef.current = fitKey;
      setZoom(next.zoom);
      setPanX(next.panX);
      setPanY(next.panY);
      setBaselineZoom(next.zoom);
    };

    const ro = new ResizeObserver(() => {
      requestAnimationFrame(tryFit);
    });
    ro.observe(el);
    requestAnimationFrame(tryFit);
    return () => ro.disconnect();
  }, [project.id, project.posterHeight, project.posterWidth]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space") {
        return;
      }
      if (!spaceKeyActivatesCanvasPan(event.target, viewportRef.current)) {
        return;
      }
      event.preventDefault();
      setSpaceHeld(true);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space") {
        return;
      }
      setSpaceHeld(false);
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) {
      return;
    }

    const onWheel = (event: WheelEvent) => {
      const rect = el.getBoundingClientRect();
      const { zoom: z, panX: px, panY: py } = viewRef.current;

      let deltaX = event.deltaX;
      let deltaY = event.deltaY;
      if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
        deltaX *= 16;
        deltaY *= 16;
      } else if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
        deltaX *= rect.width;
        deltaY *= rect.height;
      }

      const zoomGesture = event.ctrlKey || event.metaKey;

      if (zoomGesture) {
        event.preventDefault();
        const mx = event.clientX - rect.left;
        const my = event.clientY - rect.top;
        const ox = (mx - px) / z;
        const oy = (my - py) / z;
        const factor = Math.exp(-deltaY * ZOOM_WHEEL_SENSITIVITY);
        const newZoom = clamp(z * factor, MIN_ZOOM, MAX_ZOOM);
        const newPanX = mx - ox * newZoom;
        const newPanY = my - oy * newZoom;
        viewRef.current = {
          zoom: newZoom,
          panX: newPanX,
          panY: newPanY,
        };
        setZoom(newZoom);
        setPanX(newPanX);
        setPanY(newPanY);
        return;
      }

      event.preventDefault();
      const nextPanX = px - deltaX;
      const nextPanY = py - deltaY;
      viewRef.current = { zoom: z, panX: nextPanX, panY: nextPanY };
      setPanX(nextPanX);
      setPanY(nextPanY);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const endViewportPan = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = panDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    panDragRef.current = null;
    setViewportPanPointerId(null);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* capture may already be released */
    }
  };

  const handleViewportPointerMove = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const drag = panDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    const nextPanX = drag.startPanX + event.clientX - drag.startClientX;
    const nextPanY = drag.startPanY + event.clientY - drag.startClientY;
    viewRef.current = {
      zoom: viewRef.current.zoom,
      panX: nextPanX,
      panY: nextPanY,
    };
    setPanX(nextPanX);
    setPanY(nextPanY);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragState || !viewportRef.current) {
      return;
    }

    const rect = viewportRef.current.getBoundingClientRect();
    const { zoom: z, panX: px, panY: py } = viewRef.current;
    const p = clientToPoster(event.clientX, event.clientY, rect, z, px, py);

    onMove(
      dragState.elementId,
      p.x - dragState.offsetX,
      p.y - dragState.offsetY,
    );
  };

  const applyFitToViewport = useCallback(() => {
    const el = viewportRef.current;
    if (!el) {
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) {
      return;
    }
    const next = computeFitFromViewportRect(
      r,
      project.posterWidth,
      project.posterHeight,
    );
    viewRef.current = {
      zoom: next.zoom,
      panX: next.panX,
      panY: next.panY,
    };
    setZoom(next.zoom);
    setPanX(next.panX);
    setPanY(next.panY);
    setBaselineZoom(next.zoom);
  }, [project.posterHeight, project.posterWidth]);

  const showZoomHud = Math.abs(zoom - baselineZoom) > ZOOM_BASELINE_EPSILON;

  return (
    <div
      ref={viewportRef}
      className={cn(
        "relative h-full min-h-0 min-w-0 touch-none overflow-hidden bg-[#ebebeb] select-none dark:bg-[#232323]",
        spaceHeld && viewportPanPointerId === null && "cursor-grab",
        viewportPanPointerId !== null && "cursor-grabbing",
      )}
      aria-label="Poster canvas"
      onPointerDownCapture={(event) => {
        if (
          event.target === event.currentTarget &&
          event.button === 0 &&
          !spaceHeld
        ) {
          onSelect(null);
        }

        const spacePan = spaceHeld && event.button === 0;
        const middlePan = event.button === 1;
        if (!spacePan && !middlePan) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        const v = viewRef.current;
        panDragRef.current = {
          pointerId: event.pointerId,
          startClientX: event.clientX,
          startClientY: event.clientY,
          startPanX: v.panX,
          startPanY: v.panY,
        };
        setViewportPanPointerId(event.pointerId);
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={handleViewportPointerMove}
      onPointerUp={endViewportPan}
      onPointerCancel={endViewportPan}
      onLostPointerCapture={endViewportPan}
    >
      <div
        className="pointer-events-none absolute left-0 top-0 origin-top-left will-change-transform"
        style={{
          transform: `translate(${panX}px, ${panY}px)`,
        }}
      >
        <div
          ref={stageRef}
          role="button"
          tabIndex={0}
          className="pointer-events-auto relative shrink-0 overflow-visible outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{
            width: `${project.posterWidth * zoom}px`,
            height: `${project.posterHeight * zoom}px`,
            backgroundColor: project.backgroundColor,
          }}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDragState(null)}
          onPointerLeave={() => setDragState(null)}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onSelect(null);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              onSelect(null);
            }
          }}
        >
          {sortedElements.map((element) => {
            const isSelected = element.id === selectedElementId;

            return (
              <div
                key={element.id}
                role="button"
                tabIndex={0}
                className={cn(
                  "absolute outline-none focus-visible:shadow-[0_0_0_2px_#2198ed]",
                  element.locked
                    ? "cursor-default"
                    : spaceHeld
                      ? "cursor-grab"
                      : "cursor-move",
                )}
                style={{
                  left: `${element.x * zoom}px`,
                  top: `${element.y * zoom}px`,
                  width: `${element.width * zoom}px`,
                  height: `${element.height * zoom}px`,
                  transform: `rotate(${element.rotation}deg)`,
                  transformOrigin: "center",
                }}
                onPointerDown={(event) => {
                  if (spaceHeld || element.locked || !viewportRef.current) {
                    return;
                  }

                  event.stopPropagation();
                  const rect = viewportRef.current.getBoundingClientRect();
                  const { zoom: z, panX: px, panY: py } = viewRef.current;
                  const p = clientToPoster(
                    event.clientX,
                    event.clientY,
                    rect,
                    z,
                    px,
                    py,
                  );
                  setDragState({
                    elementId: element.id,
                    offsetX: p.x - element.x,
                    offsetY: p.y - element.y,
                  });
                  onSelect(element.id);
                }}
                onClick={(event) => {
                  event.stopPropagation();
                  onSelect(element.id);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.stopPropagation();
                    onSelect(element.id);
                  }
                }}
              >
                {isSelected ? (
                  <span
                    className="absolute bottom-full left-0 z-10 max-w-48 translate-y-px truncate rounded-t-[3px] bg-[#2198ed] px-1.5 py-0.5 text-left text-[11px] font-medium leading-tight text-white shadow-sm"
                    title={element.name}
                  >
                    {element.name}
                  </span>
                ) : null}
                <div className="relative h-full w-full">
                  <div
                    className="h-full w-full overflow-hidden transition-none"
                    style={posterOverflowMaskStyle(
                      zoom,
                      project.posterWidth,
                      project.posterHeight,
                      element.x,
                      element.y,
                      element.width,
                      element.height,
                    )}
                  >
                    {renderElementPreview(element, accessToken, zoom)}
                  </div>
                  {isSelected ? (
                    <div
                      className="pointer-events-none absolute inset-0 z-[1] border-2 border-[#2198ed]"
                      aria-hidden
                    />
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showZoomHud ? (
        <div
          className="pointer-events-none absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 justify-center"
          role="status"
        >
          <div
            className={cn(
              "pointer-events-auto flex items-center gap-2 rounded-lg border border-border/80 bg-background/95 px-2.5 py-1.5 text-sm shadow-lg backdrop-blur-sm",
              "text-foreground",
            )}
          >
            <span className="min-w-[2.75rem] tabular-nums text-muted-foreground">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              className="size-7"
              aria-label={t("editorCanvasZoomFitAria")}
              title={t("editorCanvasZoomFitAria")}
              onClick={applyFitToViewport}
            >
              <RotateCcwIcon className="size-3.5 opacity-80" aria-hidden />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function renderElementPreview(
  element: EditorElement,
  accessToken: string | null,
  layoutZoom: number,
) {
  switch (element.type) {
    case "star-map":
      return (
        <StarMapPreview
          element={element}
          accessToken={accessToken}
          layoutZoom={layoutZoom}
        />
      );
    case "date":
      return <DatePreview element={element} layoutZoom={layoutZoom} />;
    case "divider":
      return <DividerPreview element={element} layoutZoom={layoutZoom} />;
    case "text":
    default:
      return <TextPreview element={element} layoutZoom={layoutZoom} />;
  }
}

function StarMapPreview({
  element,
  accessToken,
  layoutZoom,
}: {
  element: StarMapElement;
  accessToken: string | null;
  layoutZoom: number;
}) {
  const normalized = useMemo(
    () => normalizeStarMapConfig(element.config),
    [element.config],
  );
  const previewKey = useMemo(() => JSON.stringify(normalized), [normalized]);

  const [liveSrc, setLiveSrc] = useState<string | null>(null);
  const [isPreviewRefreshing, setIsPreviewRefreshing] = useState(false);

  const fallbackSrc =
    element.projectId && !accessToken
      ? getStarMapImage(element.projectId, previewKey)
      : null;

  useEffect(() => {
    const projectId = element.projectId;
    const token = accessToken;

    if (!token || !projectId) {
      if (liveSrc) {
        queueMicrotask(() => setLiveSrc(null));
      }
      queueMicrotask(() => setIsPreviewRefreshing(false));
      return;
    }

    setIsPreviewRefreshing(true);
    const ac = new AbortController();

    void (async () => {
      try {
        const svgText = await fetchStarMapPreview(
          token,
          projectId,
          previewKey,
          {
            signal: ac.signal,
          },
        );

        if (ac.signal.aborted) {
          return;
        }

        setLiveSrc(svgText);
      } catch {
        if (!ac.signal.aborted) {
          setLiveSrc(null);
        }
      } finally {
        if (!ac.signal.aborted) {
          setIsPreviewRefreshing(false);
        }
      }
    })();

    return () => {
      ac.abort();
    };
  }, [accessToken, element.projectId, previewKey]); // eslint-disable-line react-hooks/exhaustive-deps -- previewKey tracks config; omit element.config (new refs after load) and liveSrc (refetch loop)

  const imageSrc = liveSrc ?? fallbackSrc;
  const isCircle = normalized.shape === "circle";

  return (
    <div
      className={cn(
        "w-full h-full relative overflow-hidden",
        isCircle ? "rounded-full" : "rounded-none",
      )}
      style={{
        backgroundColor: normalized.backgroundColor,
        borderWidth: layoutZoom,
        borderStyle: "solid",
        borderColor: "rgba(255, 255, 255, 0.1)",
      }}
    >
      {imageSrc && (
        <div
          className="absolute inset-0 w-full h-full transition-[filter] duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[filter] [&_svg]:h-full [&_svg]:w-full [&_svg]:block"
          style={{
            filter: isPreviewRefreshing ? `blur(${2 * layoutZoom}px)` : "none",
          }}
          dangerouslySetInnerHTML={{ __html: imageSrc }}
        />
      )}
      {isPreviewRefreshing ? (
        <div
          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
          aria-hidden
        >
          <div className="rounded-full bg-background/55 p-2.5 shadow-sm ring-1 ring-border/50 backdrop-blur-[1px]">
            <Loader2Icon
              className="size-6 animate-spin text-foreground"
              aria-hidden
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function DatePreview({
  element,
  layoutZoom,
}: {
  element: DateElement;
  layoutZoom: number;
}) {
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    dateStyle:
      element.config.format === "numeric"
        ? undefined
        : element.config.format === "short"
          ? undefined
          : "long",
    month: element.config.format === "short" ? "short" : undefined,
    day: element.config.format === "short" ? "numeric" : undefined,
    year: element.config.format === "short" ? "numeric" : undefined,
  }).format(new Date(element.config.date));

  return (
    <div
      className="w-full h-full flex items-center justify-center text-center"
      style={{
        color: element.config.color,
        fontFamily: element.config.fontFamily,
        fontSize: `${element.config.fontSize * layoutZoom}px`,
        fontWeight: element.config.fontWeight,
      }}
    >
      {formattedDate}
    </div>
  );
}

function DividerPreview({
  element,
  layoutZoom,
}: {
  element: DividerElement;
  layoutZoom: number;
}) {
  return (
    <div className="w-full h-full flex items-center">
      <div
        className="w-full rounded-full"
        style={{
          height: `${element.config.thickness * layoutZoom}px`,
          backgroundColor: element.config.color,
        }}
      />
    </div>
  );
}

function TextPreview({
  element,
  layoutZoom,
}: {
  element: TextElement;
  layoutZoom: number;
}) {
  const pad = 8 * layoutZoom;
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
      {element.config.text}
    </div>
  );
}
