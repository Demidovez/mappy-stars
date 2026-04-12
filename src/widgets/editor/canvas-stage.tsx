import {
  useMemo,
  useRef,
  useState,
  useEffect,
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
import { useLocale } from "@/shared/lib/i18n";
import { cn } from "@/shared/lib/utils";

interface DragState {
  elementId: string;
  offsetX: number;
  offsetY: number;
}

interface CanvasStageProps {
  project: EditorProject;
  selectedElementId: string | null;
  accessToken: string | null;
  onSelect: (elementId: string) => void;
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
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  const sortedElements = useMemo(
    () =>
      [...project.elements].sort(
        (left, right) => left.layerOrder - right.layerOrder,
      ),
    [project.elements],
  );

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragState || !stageRef.current) {
      return;
    }

    const rect = stageRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left - dragState.offsetX;
    const y = event.clientY - rect.top - dragState.offsetY;

    onMove(dragState.elementId, x, y);
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-4 border border-border rounded-2xl p-4 min-h-full transition-colors bg-card text-card-foreground",
      )}
    >
      <h2 className="font-semibold">{t("editor")}</h2>
      <div
        className={cn(
          "rounded-xl p-3 lg:p-6 flex justify-center overflow-auto transition-colors bg-muted dark:bg-neutral-950",
        )}
      >
        <div className="rounded-none shadow-lg transition-shadow">
          <div
            ref={stageRef}
            role="button"
            tabIndex={0}
            className="relative rounded-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring"
            style={{
              width: `${project.posterWidth}px`,
              height: `${project.posterHeight}px`,
              backgroundColor: project.backgroundColor,
            }}
            onPointerMove={handlePointerMove}
            onPointerUp={() => setDragState(null)}
            onPointerLeave={() => setDragState(null)}
            onClick={() => onSelect(project.elements[0]?.id ?? "")}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                onSelect(project.elements[0]?.id ?? "");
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
                    "absolute outline-none focus-visible:ring-2 focus-visible:ring-[#2198ed]",
                    element.locked ? "cursor-default" : "cursor-move",
                  )}
                  style={{
                    left: `${element.x}px`,
                    top: `${element.y}px`,
                    width: `${element.width}px`,
                    height: `${element.height}px`,
                    transform: `rotate(${element.rotation}deg)`,
                    transformOrigin: "center",
                  }}
                  onPointerDown={(event) => {
                    if (element.locked || !stageRef.current) {
                      return;
                    }

                    event.stopPropagation();
                    const rect = stageRef.current.getBoundingClientRect();
                    setDragState({
                      elementId: element.id,
                      offsetX: event.clientX - rect.left - element.x,
                      offsetY: event.clientY - rect.top - element.y,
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
                      className="absolute bottom-full left-0 z-10 max-w-48 truncate rounded-t-sm bg-[#2198ed] px-1.5 py-0.5 text-left text-[11px] font-medium leading-tight text-white shadow-sm"
                      title={element.name}
                    >
                      {element.name}
                    </span>
                  ) : null}
                  <div
                    className={cn(
                      "h-full w-full overflow-hidden rounded-none transition-none",
                      isSelected
                        ? "border-2 border-[#2198ed]"
                        : "border-2 border-transparent",
                    )}
                  >
                    {renderElementPreview(element, accessToken)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function renderElementPreview(
  element: EditorElement,
  accessToken: string | null,
) {
  switch (element.type) {
    case "star-map":
      return <StarMapPreview element={element} accessToken={accessToken} />;
    case "date":
      return <DatePreview element={element} />;
    case "divider":
      return <DividerPreview element={element} />;
    case "text":
    default:
      return <TextPreview element={element} />;
  }
}

function StarMapPreview({
  element,
  accessToken,
}: {
  element: StarMapElement;
  accessToken: string | null;
}) {
  const normalized = useMemo(
    () => normalizeStarMapConfig(element.config),
    [element.config],
  );
  const previewKey = useMemo(() => JSON.stringify(normalized), [normalized]);

  const [liveSrc, setLiveSrc] = useState<string | null>(null);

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
      return;
    }

    const ac = new AbortController();
    const payload = normalizeStarMapConfig(element.config) as unknown as Record<
      string,
      unknown
    >;

    void (async () => {
      try {
        const svgText = await fetchStarMapPreview(token, projectId, payload, {
          signal: ac.signal,
        });

        if (ac.signal.aborted) {
          return;
        }

        setLiveSrc(svgText);
      } catch {
        if (!ac.signal.aborted) {
          setLiveSrc(null);
        }
      }
    })();

    return () => {
      ac.abort();
    };
  }, [accessToken, element.projectId, previewKey, element.config, liveSrc]);

  const imageSrc = liveSrc ?? fallbackSrc;
  const isCircle = normalized.shape === "circle";

  return (
    <div
      className={cn(
        "w-full h-full border border-white/10 relative overflow-hidden",
        isCircle ? "rounded-full" : "rounded-none",
      )}
      style={{ backgroundColor: normalized.backgroundColor }}
    >
      {imageSrc && (
        <div
          className="absolute inset-0 w-full h-full [&_svg]:w-full [&_svg]:h-full [&_svg]:block"
          dangerouslySetInnerHTML={{ __html: imageSrc }}
        />
      )}
    </div>
  );
}

function DatePreview({ element }: { element: DateElement }) {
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
        fontSize: `${element.config.fontSize}px`,
        fontWeight: element.config.fontWeight,
      }}
    >
      {formattedDate}
    </div>
  );
}

function DividerPreview({ element }: { element: DividerElement }) {
  return (
    <div className="w-full h-full flex items-center">
      <div
        className="w-full rounded-full"
        style={{
          height: `${element.config.thickness}px`,
          backgroundColor: element.config.color,
        }}
      />
    </div>
  );
}

function TextPreview({ element }: { element: TextElement }) {
  return (
    <div
      className={cn(
        "w-full h-full flex p-2 whitespace-pre-wrap",
        element.config.align === "left"
          ? "items-start justify-start"
          : element.config.align === "right"
            ? "items-start justify-end"
            : "items-start justify-center",
      )}
      style={{
        color: element.config.color,
        fontFamily: element.config.fontFamily,
        fontSize: `${element.config.fontSize}px`,
        textAlign: element.config.align,
      }}
    >
      {element.config.text}
    </div>
  );
}
