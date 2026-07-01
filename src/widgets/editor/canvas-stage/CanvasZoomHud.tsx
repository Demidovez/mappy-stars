import { Fullscreen, Redo2, Trash2, Undo2 } from "lucide-react";
import { type RefObject, useCallback } from "react";

import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import { Button, Slider } from "@/shared/ui";
import { ICON_BUTTON_HOVER_CLASS } from "@/shared/ui/dropdown-item-interaction";

import { ZOOM_HUD_MAX_PERCENT_OF_FIT, ZOOM_HUD_MIN_PERCENT_OF_FIT } from "./utils/constants";

interface CanvasZoomHudProps {
  canRedo: boolean;
  canUndo: boolean;
  hasSelection: boolean;
  historyControlsVisible: boolean;
  isMultiSelection: boolean;
  zoomHudRef: RefObject<HTMLDivElement | null>;
  zoomPercent: number;
  zoomSliderOpen: boolean;
  zoomHudBottomOffsetClassName?: string;
  onDeleteSelected: () => void;
  onFit: () => void;
  onZoomPanelWheel: (event: React.WheelEvent<HTMLDivElement>) => void;
  onZoomPercentButtonClick: () => void;
  onZoomSliderChange: (value: number[]) => void;
  t: (key: string) => string;
  onRedo?: () => void;
  onUndo?: () => void;
}

export const CanvasZoomHud = ({
  canRedo,
  canUndo,
  hasSelection,
  historyControlsVisible,
  isMultiSelection,
  onDeleteSelected,
  onFit,
  onRedo,
  onUndo,
  onZoomPanelWheel,
  onZoomPercentButtonClick,
  onZoomSliderChange,
  t,
  zoomHudRef,
  zoomPercent,
  zoomSliderOpen,
  zoomHudBottomOffsetClassName,
}: CanvasZoomHudProps) => {
  const handleUndoClick = useCallback(() => {
    trackUmamiEvent("editor_undo");
    onUndo?.();
  }, [onUndo]);

  const handleRedoClick = useCallback(() => {
    trackUmamiEvent("editor_redo");
    onRedo?.();
  }, [onRedo]);

  const handleFitClick = useCallback(() => {
    trackUmamiEvent("canvas_fit");
    onFit();
  }, [onFit]);

  const handleZoomSliderChangeTracked = useCallback(
    (value: number[]) => {
      trackUmamiEvent("canvas_zoom");
      onZoomSliderChange(value);
    },
    [onZoomSliderChange],
  );

  return (
    <div
      className={cn(
        "pointer-events-none absolute left-1/2 z-20 flex -translate-x-1/2 flex-col items-center",
        zoomHudBottomOffsetClassName ?? "bottom-4",
      )}
      ref={zoomHudRef}
      role="status"
    >
      {zoomSliderOpen ? (
        <div
          className="pointer-events-auto mb-2 flex w-48 flex-col gap-1 rounded-xl border border-border/80 bg-background/95 px-3 py-2.5 shadow-lg backdrop-blur-sm"
          onWheel={onZoomPanelWheel}
        >
          <Slider
            aria-label={t("editorCanvasZoomSliderAria")}
            max={ZOOM_HUD_MAX_PERCENT_OF_FIT}
            min={ZOOM_HUD_MIN_PERCENT_OF_FIT}
            onValueChange={handleZoomSliderChangeTracked}
            step={1}
            value={[zoomPercent]}
          />
        </div>
      ) : null}
      <div
        className={cn(
          "pointer-events-auto flex items-center gap-2 rounded-xl border border-border/80 bg-background/95 px-2.5 py-1.5 text-sm shadow-lg backdrop-blur-sm",
          "text-foreground",
        )}
      >
        {historyControlsVisible && onUndo && onRedo ? (
          <>
            <Button
              aria-label={t("editorUndoAria")}
              className="size-7"
              disabled={!canUndo}
              onClick={handleUndoClick}
              size="icon-sm"
              title={t("editorUndoAria")}
              type="button"
              variant="secondary"
            >
              <Undo2 aria-hidden className="size-3.5 opacity-80" />
            </Button>
            <Button
              aria-label={t("editorRedoAria")}
              className="size-7"
              disabled={!canRedo}
              onClick={handleRedoClick}
              size="icon-sm"
              title={t("editorRedoAria")}
              type="button"
              variant="secondary"
            >
              <Redo2 aria-hidden className="size-3.5 opacity-80" />
            </Button>
            <div aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-border" />
          </>
        ) : null}
        <button
          aria-expanded={zoomSliderOpen}
          aria-label={t("editorCanvasZoomPercentAria")}
          className={cn(
            "min-w-11 rounded-md px-1 py-0.5 text-left tabular-nums text-muted-foreground transition-colors",
            ICON_BUTTON_HOVER_CLASS,
            "hover:text-foreground",
            zoomSliderOpen && "bg-[#00373e]/7 text-foreground",
          )}
          onClick={onZoomPercentButtonClick}
          type="button"
        >
          {zoomPercent}%
        </button>
        <Button
          aria-label={t("editorCanvasZoomFitAria")}
          className="size-7"
          onClick={handleFitClick}
          size="icon-sm"
          title={t("editorCanvasZoomFitAria")}
          type="button"
          variant="secondary"
        >
          <Fullscreen aria-hidden className="size-3.5 opacity-80" />
        </Button>
        {hasSelection ? (
          <>
            <div aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-border" />
            <Button
              aria-label={isMultiSelection ? t("editorCanvasDeleteSelectedAria") : t("delete")}
              className="size-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={onDeleteSelected}
              size="icon-sm"
              title={isMultiSelection ? t("editorCanvasDeleteSelectedAria") : t("delete")}
              type="button"
              variant="secondary"
            >
              <Trash2 aria-hidden className="size-3.5" />
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
};
