import { useLocale } from "@/shared/lib/i18n/use-locale";
import { cn } from "@/shared/lib/utils";

import { AlignmentGuidesOverlay } from "./AlignmentGuidesOverlay";
import { CanvasElementLayer } from "./CanvasElementLayer";
import { CanvasSelectionChrome } from "./CanvasSelectionChrome";
import { CanvasZoomHud } from "./CanvasZoomHud";
import { useCanvasStageController } from "./hooks/useCanvasStageController";
import { MarqueeOverlay } from "./MarqueeOverlay";
import { PosterCanvasBackground } from "./previews/PosterCanvasBackground";
import { EDITOR_WORKSPACE_BG_CLASS, LAYER_ORDER_DRAG_PREVIEW_ROTATE_Y_DEG } from "./utils/constants";
import { type CanvasStageProps } from "./utils/types";

export const CanvasStage = (props: CanvasStageProps) => {
  const {
    project,
    selectedElementIds,
    isAuthenticated,
    onSelect,
    historyHudVisible = false,
    canUndo = false,
    canRedo = false,
    onUndo,
    onRedo,
    layerOrderDragPreview = false,
    layerOrderDragActiveId = null,
    isMobile = false,
    zoomHudBottomOffsetClassName,
  } = props;

  const { t } = useLocale();

  const {
    alignmentGuides,
    applyFitToViewport,
    committedVisibleStackIndexById,
    dragState,
    handleDeleteSelectedClick,
    handleDividerResizeHandlePointerDown,
    handleImageResizeHandlePointerDown,
    handleLayerPointerDown,
    handleStageClick,
    handleStageKeyDown,
    handleStageLostPointerCapture,
    handleStagePointerCancel,
    handleStagePointerDown,
    handleStagePointerLeave,
    handleStagePointerMove,
    handleStagePointerUp,
    handleStarMapResizeHandlePointerDown,
    handleViewportLostPointerCapture,
    handleViewportPointerCancel,
    handleViewportPointerDownCapture,
    handleViewportPointerMove,
    handleViewportPointerUp,
    handleZoomPanelWheel,
    handleZoomPercentButtonClick,
    handleZoomSliderChange,
    isViewReady,
    marqueeBox,
    marqueeStroke,
    panX,
    panY,
    selectedIdSet,
    selectionChromeLight,
    sortedElements,
    spaceHeld,
    stageRef,
    viewportPanPointerId,
    viewportRef,
    zoom,
    zoomHudRef,
    zoomPercentForHud,
    zoomSliderOpen,
  } = useCanvasStageController(props);

  return (
    <div
      aria-label="Poster canvas"
      className={cn(
        "relative h-full min-h-0 min-w-0 touch-none overflow-hidden select-none",
        EDITOR_WORKSPACE_BG_CLASS,
        spaceHeld && viewportPanPointerId === null && "cursor-grab",
        viewportPanPointerId !== null && "cursor-grabbing",
        marqueeBox !== null && "cursor-crosshair",
        dragState !== null && "cursor-grabbing",
      )}
      onLostPointerCapture={handleViewportLostPointerCapture}
      onPointerCancel={handleViewportPointerCancel}
      onPointerDownCapture={handleViewportPointerDownCapture}
      onPointerMove={handleViewportPointerMove}
      onPointerUp={handleViewportPointerUp}
      ref={viewportRef}
    >
      <div
        className={cn(
          "pointer-events-none absolute left-0 top-0 origin-top-left will-change-transform",
          !isViewReady && "invisible",
        )}
        style={{
          transform: `translate(${panX}px, ${panY}px)`,
        }}
      >
        <div
          className={cn(
            "pointer-events-auto relative shrink-0 overflow-visible outline-none focus-visible:ring-2 focus-visible:ring-ring",
            layerOrderDragPreview && "transform-3d",
            dragState !== null && "cursor-grabbing",
          )}
          onClick={handleStageClick}
          onKeyDown={handleStageKeyDown}
          onLostPointerCapture={handleStageLostPointerCapture}
          onPointerCancel={handleStagePointerCancel}
          onPointerDown={handleStagePointerDown}
          onPointerLeave={handleStagePointerLeave}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          ref={stageRef}
          role="button"
          style={{
            width: `${project.config.width * zoom}px`,
            height: `${project.config.height * zoom}px`,
            ...(layerOrderDragPreview
              ? {
                  transform: `perspective(${Math.min(
                    2400,
                    Math.max(900, project.config.width * zoom * 3),
                  )}px) rotateY(${LAYER_ORDER_DRAG_PREVIEW_ROTATE_Y_DEG}deg)`,
                  transformOrigin: "50% 50% 0",
                  transformStyle: "preserve-3d",
                  transition: "transform 300ms cubic-bezier(0.4, 0, 0.2, 1)",
                }
              : {
                  transform: "none",
                  transition: "transform 300ms cubic-bezier(0.4, 0, 0.2, 1)",
                }),
          }}
          tabIndex={0}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 z-0"
            style={{ backgroundColor: project.config.background.color }}
          />
          <PosterCanvasBackground
            isAuthenticated={isAuthenticated}
            objectFit={project.config.background.objectFit}
            objectPosition={project.config.background.objectPosition}
            userImageId={project.config.background.imageVisible === false ? null : project.config.background.imageId}
          />
          {sortedElements.map((element, stackIndex) => (
            <CanvasElementLayer
              committedVisibleStackIndexById={committedVisibleStackIndexById}
              dragState={dragState}
              element={element}
              isAuthenticated={isAuthenticated}
              isSelected={selectedIdSet.has(element.id)}
              key={element.id}
              layerOrderDragActiveId={layerOrderDragActiveId}
              layerOrderDragPreview={layerOrderDragPreview}
              onLayerPointerDown={handleLayerPointerDown}
              onSelect={onSelect}
              project={project}
              spaceHeld={spaceHeld}
              stackIndex={stackIndex}
              zoom={zoom}
            />
          ))}

          {selectedElementIds.length > 0 ? (
            <div className={cn("pointer-events-none absolute inset-0 z-14", layerOrderDragPreview && "transform-3d")}>
              {sortedElements.map((element, stackIndex) => {
                if (!selectedIdSet.has(element.id)) {
                  return null;
                }

                return (
                  <CanvasSelectionChrome
                    committedVisibleStackIndexById={committedVisibleStackIndexById}
                    element={element}
                    key={`selection-chrome-${element.id}`}
                    layerOrderDragActiveId={layerOrderDragActiveId}
                    layerOrderDragPreview={layerOrderDragPreview}
                    onDividerResizeHandlePointerDown={handleDividerResizeHandlePointerDown}
                    onImageResizeHandlePointerDown={handleImageResizeHandlePointerDown}
                    onStarMapResizeHandlePointerDown={handleStarMapResizeHandlePointerDown}
                    selectedElementIdsLength={selectedElementIds.length}
                    selectionChromeLight={selectionChromeLight}
                    stackIndex={stackIndex}
                    touchFriendlyResize={isMobile}
                    zoom={zoom}
                  />
                );
              })}
            </div>
          ) : null}

          <AlignmentGuidesOverlay
            guides={alignmentGuides}
            posterHeight={project.config.height}
            posterWidth={project.config.width}
            zoom={zoom}
          />
        </div>
      </div>

      <MarqueeOverlay box={marqueeBox} selectionChromeLight={selectionChromeLight} stroke={marqueeStroke} />

      {isViewReady ? (
        <CanvasZoomHud
          canRedo={canRedo}
          canUndo={canUndo}
          hasSelection={selectedElementIds.length > 0}
          historyControlsVisible={historyHudVisible}
          isMultiSelection={selectedElementIds.length > 1}
          onDeleteSelected={handleDeleteSelectedClick}
          onFit={applyFitToViewport}
          onRedo={onRedo}
          onUndo={onUndo}
          onZoomPanelWheel={handleZoomPanelWheel}
          onZoomPercentButtonClick={handleZoomPercentButtonClick}
          onZoomSliderChange={handleZoomSliderChange}
          t={t}
          zoomHudBottomOffsetClassName={zoomHudBottomOffsetClassName}
          zoomHudRef={zoomHudRef}
          zoomPercent={zoomPercentForHud}
          zoomSliderOpen={zoomSliderOpen}
        />
      ) : null}
    </div>
  );
};
