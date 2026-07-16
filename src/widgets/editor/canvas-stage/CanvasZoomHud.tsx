import { Fullscreen, Redo2, Trash2, Undo2 } from "lucide-react";
import { type RefObject, useCallback } from "react";

import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import { Button, Slider } from "@/shared/ui";
import { BRAND_SUBTLE_SURFACE_CLASS, ICON_BUTTON_HOVER_CLASS } from "@/shared/ui/dropdown-item-interaction";

import { ZOOM_HUD_MAX_PERCENT_OF_FIT, ZOOM_HUD_MIN_PERCENT_OF_FIT } from "./utils/constants";
import { trackCanvasZoomSlider } from "./utils/track-canvas-zoom";

interface CanvasZoomHudProps {
  canRedo: boolean;
  canUndo: boolean;
  hasSelection: boolean;
  historyControlsVisible: boolean;
  isMultiSelection: boolean;
  zoomHudRef: RefObject<HTMLDivElement | null>;
  zoomPercent: number;
  zoomSliderOpen: boolean;
  touchFriendly?: boolean;
  zoomHudBottomOffsetClassName?: string;
  onDeleteSelected: () => void;
  onFit: () => void;
  onZoomPanelWheel: (event: React.WheelEvent<HTMLDivElement>) => void;
  onZoomPercentButtonClick: () => void;
  onZoomSliderChange: (value: number[]) => void;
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
  touchFriendly = false,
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

  const handleZoomSliderCommitTracked = useCallback(() => {
    trackCanvasZoomSlider();
  }, []);

  const iconButtonClassName = touchFriendly ? "size-9" : "size-7";
  const iconClassName = touchFriendly ? "size-4 opacity-80" : "size-3.5 opacity-80";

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
          className="pointer-events-auto mb-2 flex w-48 flex-col gap-1 rounded-xl border border-border/80 bg-white px-3 py-2.5 shadow-lg"
          onWheel={onZoomPanelWheel}
        >
          <Slider
            aria-label="Poster zoom scale"
            max={ZOOM_HUD_MAX_PERCENT_OF_FIT}
            min={ZOOM_HUD_MIN_PERCENT_OF_FIT}
            onValueChange={onZoomSliderChange}
            onValueCommit={handleZoomSliderCommitTracked}
            step={1}
            value={[zoomPercent]}
          />
        </div>
      ) : null}
      <div
        className={cn(
          "pointer-events-auto flex items-center gap-2 rounded-xl border border-border/80 bg-white px-2.5 py-1.5 text-sm shadow-lg",
          "text-foreground",
          touchFriendly && "gap-1.5 px-2 py-1",
        )}
      >
        {historyControlsVisible && onUndo && onRedo ? (
          <>
            <Button
              aria-label="Undo"
              className={iconButtonClassName}
              disabled={!canUndo}
              onClick={handleUndoClick}
              size="icon-sm"
              title="Undo"
              type="button"
              variant="secondary"
            >
              <Undo2 aria-hidden className={iconClassName} />
            </Button>
            <Button
              aria-label="Redo"
              className={iconButtonClassName}
              disabled={!canRedo}
              onClick={handleRedoClick}
              size="icon-sm"
              title="Redo"
              type="button"
              variant="secondary"
            >
              <Redo2 aria-hidden className={iconClassName} />
            </Button>
            <div aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-border" />
          </>
        ) : null}
        <button
          aria-expanded={zoomSliderOpen}
          aria-label="Show zoom scale slider (0–100 corresponds to minimum–maximum zoom)"
          className={cn(
            "min-w-11 rounded-md px-1 py-0.5 text-left tabular-nums text-muted-foreground transition-colors",
            ICON_BUTTON_HOVER_CLASS,
            "hover:text-foreground",
            touchFriendly && "min-h-9 px-1.5 py-1.5",
            zoomSliderOpen && cn(BRAND_SUBTLE_SURFACE_CLASS, "text-foreground"),
          )}
          onClick={onZoomPercentButtonClick}
          type="button"
        >
          {zoomPercent}%
        </button>
        <Button
          aria-label="Reset zoom to fit the poster in the viewport and center it"
          className={iconButtonClassName}
          onClick={handleFitClick}
          size="icon-sm"
          title="Reset zoom to fit the poster in the viewport and center it"
          type="button"
          variant="secondary"
        >
          <Fullscreen aria-hidden className={iconClassName} />
        </Button>
        {hasSelection ? (
          <>
            <div aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-border" />
            <Button
              aria-label={isMultiSelection ? "Delete selected elements" : "Delete"}
              className={cn(iconButtonClassName, "text-destructive hover:bg-destructive/10 hover:text-destructive")}
              onClick={onDeleteSelected}
              size="icon-sm"
              title={isMultiSelection ? "Delete selected elements" : "Delete"}
              type="button"
              variant="secondary"
            >
              <Trash2 aria-hidden className={touchFriendly ? "size-4" : "size-3.5"} />
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
};
