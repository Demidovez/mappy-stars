import { useTheme } from "next-themes";
import {
  useMemo,
  useRef,
  useState,
  useEffect,
  type PointerEvent as ReactPointerEvent,
} from "react";

import {
  DateElement,
  DividerElement,
  EditorElement,
  EditorProject,
  StarMapElement,
  TextElement,
} from "@/entities/project";
import { fetchStarMapPreview, getStarMapImage } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { normalizeStarMapConfig } from "@/shared/lib/star-map-config";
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
  const { resolvedTheme } = useTheme();
  const { t } = useLocale();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const isDark = resolvedTheme === "dark";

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
    const x = clamp(
      event.clientX - rect.left - dragState.offsetX,
      0,
      project.posterWidth,
    );
    const y = clamp(
      event.clientY - rect.top - dragState.offsetY,
      0,
      project.posterHeight,
    );

    onMove(dragState.elementId, x, y);
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-4 border rounded-2xl p-4 min-h-full transition-colors",
        isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200",
      )}
    >
      <h2 className="font-semibold">{t("editor")}</h2>
      <div
        className={cn(
          "rounded-xl p-3 lg:p-6 flex justify-center overflow-auto transition-colors",
          isDark ? "bg-slate-950" : "bg-slate-100",
        )}
      >
        <div
          ref={stageRef}
          role="button"
          tabIndex={0}
          className="relative rounded-xl shadow-lg transition-shadow outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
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
                  "absolute overflow-hidden rounded-lg transition-[border-width,border-color] outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                  isSelected
                    ? "border-2 border-blue-400"
                    : "border border-transparent",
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
                {renderElementPreview(element, accessToken)}
              </div>
            );
          })}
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
    if (!accessToken || !element.projectId) {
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
        const svgText = await fetchStarMapPreview(
          accessToken,
          element.projectId!,
          payload,
          { signal: ac.signal },
        );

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

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}
