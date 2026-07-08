import { useCallback, useRef } from "react";

import { type CanvasStageProps, type ViewState } from "../utils/types";

import { useCanvasModel } from "./useCanvasModel";
import { useCanvasTouchGestures } from "./useCanvasTouchGestures";
import { useCanvasView } from "./useCanvasView";
import { useCanvasZoomHud } from "./useCanvasZoomHud";
import { useElementDrag } from "./useElementDrag";
import { useElementResize } from "./useElementResize";
import { useLayerOrderDragFit } from "./useLayerOrderDragFit";
import { useMarqueeSelection } from "./useMarqueeSelection";
import { useRevealCanvasSelection } from "./useRevealCanvasSelection";
import { useStagePointerRouting } from "./useStagePointerRouting";
import { useViewportPointerRouting } from "./useViewportPointerRouting";

/** Wires the canvas refs, view/zoom state, gesture hooks, and pointer routing into one bag for the view. */
export function useCanvasStageController(props: CanvasStageProps) {
  const {
    project,
    selectedElementIds,
    isAuthenticated,
    onSelect,
    onMarqueeSelect,
    onMoveElements,
    onStarMapResize,
    onStarMapResizeGestureEnd,
    onRemoveSelected,
    onMoveGestureStart,
    onCanvasElementDragStart,
    onCanvasElementDragEnd,
    layerOrderDragPreview = false,
    layerOrderPreviewElements = null,
    layerOrderDragActiveId = null,
    revealCanvasSelectionRequest = null,
    onRevealCanvasSelectionRequestHandled,
    isMobile = false,
  } = props;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<ViewState>({ zoom: 1, panX: 0, panY: 0 });
  /** One active element gesture (drag or resize) captured on the viewport; shared so routing can disambiguate. */
  const elementDragPointerIdRef = useRef<null | number>(null);
  /**
   * `releasePointerCapture` fires a synchronous `lostpointercapture`; we must not
   * run that handler during intentional release or it will nest `endElementDrag(false)`
   * and skip `onCanvasElementDragEnd(true)`.
   */
  const suppressViewportLostCaptureRef = useRef(false);
  /** Snapshot of `selectedElementIds` when marquee starts (additive merge). */
  const marqueeAdditiveBaseRef = useRef<readonly string[]>([]);
  const suppressNextStageClickClearRef = useRef(false);

  const model = useCanvasModel({
    project,
    selectedElementIds,
    layerOrderDragPreview,
    layerOrderDragActiveId,
    layerOrderPreviewElements,
    stageRef,
  });

  const view = useCanvasView({ isAuthenticated, project, viewRef, viewportRef });
  const { setZoom, setPanX, setPanY } = view;

  useCanvasTouchGestures({
    enabled: isMobile,
    isAuthenticated,
    viewportRef,
    viewRef,
    elementDragPointerIdRef,
    setZoom,
    setPanX,
    setPanY,
    project,
  });

  useLayerOrderDragFit({ layerOrderDragPreview, project, viewRef, viewportRef, setZoom, setPanX, setPanY });

  useRevealCanvasSelection({
    onRevealCanvasSelectionRequestHandled,
    project,
    revealCanvasSelectionRequest,
    setPanX,
    setPanY,
    viewRef,
    viewportRef,
  });

  const zoomHud = useCanvasZoomHud({
    isAuthenticated,
    project,
    viewportRef,
    viewRef,
    zoom: view.zoom,
    hudViewportSize: view.hudViewportSize,
    setZoom,
    setPanX,
    setPanY,
  });

  const drag = useElementDrag({
    project,
    selectedElementIds,
    selectedIdSet: model.selectedIdSet,
    sortedElements: model.sortedElements,
    spaceHeld: view.spaceHeld,
    viewportRef,
    viewRef,
    elementDragPointerIdRef,
    suppressViewportLostCaptureRef,
    onSelect,
    onMoveElements,
    onMoveGestureStart,
    onCanvasElementDragStart,
    onCanvasElementDragEnd,
  });

  const resize = useElementResize({
    project,
    spaceHeld: view.spaceHeld,
    viewportRef,
    viewRef,
    elementDragPointerIdRef,
    suppressViewportLostCaptureRef,
    onStarMapResize,
    onStarMapResizeGestureEnd,
    onMoveGestureStart,
    onCanvasElementDragStart,
    onCanvasElementDragEnd,
  });

  const marquee = useMarqueeSelection({
    sortedElements: model.sortedElements,
    posterWidth: project.config.width,
    posterHeight: project.config.height,
    viewportRef,
    stageRef,
    viewRef,
    dragStateRef: drag.dragStateRef,
    elementDragPointerIdRef,
    marqueeAdditiveBaseRef,
    suppressNextStageClickClearRef,
    onMarqueeSelect,
    onSelect,
  });

  const viewportRouting = useViewportPointerRouting({
    abortMarqueeSession: marquee.abortMarqueeSession,
    dragStateRef: drag.dragStateRef,
    elementDragPointerIdRef,
    endElementDrag: drag.endElementDrag,
    endStarMapResize: resize.endStarMapResize,
    endViewportPan: view.endViewportPan,
    finishMarqueeOnPointerUp: marquee.finishMarqueeOnPointerUp,
    handlePointerMove: drag.handlePointerMove,
    handleStarMapResizePointerMove: resize.handleStarMapResizePointerMove,
    marqueeAdditiveBaseRef,
    marqueeSessionRef: marquee.marqueeSessionRef,
    panDragRef: view.panDragRef,
    selectedElementIds,
    setPanX,
    setPanY,
    setViewportPanPointerId: view.setViewportPanPointerId,
    spaceHeld: view.spaceHeld,
    starMapResizeRef: resize.starMapResizeRef,
    suppressViewportLostCaptureRef,
    updateMarqueeBoxFromClient: marquee.updateMarqueeBoxFromClient,
    viewRef,
    preferPanOverMarquee: isMobile,
  });

  const stageRouting = useStagePointerRouting({
    abortMarqueeSession: marquee.abortMarqueeSession,
    dragStateRef: drag.dragStateRef,
    elementDragPointerIdRef,
    endElementDrag: drag.endElementDrag,
    endStarMapResize: resize.endStarMapResize,
    finishMarqueeOnPointerUp: marquee.finishMarqueeOnPointerUp,
    handlePointerMove: drag.handlePointerMove,
    handleStarMapResizePointerMove: resize.handleStarMapResizePointerMove,
    marqueeAdditiveBaseRef,
    marqueeSessionRef: marquee.marqueeSessionRef,
    onSelect,
    selectedElementIds,
    spaceHeld: view.spaceHeld,
    starMapResizeRef: resize.starMapResizeRef,
    suppressNextStageClickClearRef,
    updateMarqueeBoxFromClient: marquee.updateMarqueeBoxFromClient,
  });

  const handleDeleteSelectedClick = useCallback(() => {
    onRemoveSelected();
  }, [onRemoveSelected]);

  return {
    ...model,
    ...zoomHud,
    ...viewportRouting,
    ...stageRouting,
    alignmentGuides: drag.alignmentGuides,
    applyFitToViewport: view.applyFitToViewport,
    dragState: drag.dragState,
    handleDeleteSelectedClick,
    handleDividerResizeHandlePointerDown: resize.handleDividerResizeHandlePointerDown,
    handleImageResizeHandlePointerDown: resize.handleImageResizeHandlePointerDown,
    handleLayerPointerDown: drag.handleLayerPointerDown,
    handleStarMapResizeHandlePointerDown: resize.handleStarMapResizeHandlePointerDown,
    handleTextResizeHandlePointerDown: resize.handleTextResizeHandlePointerDown,
    isViewReady: view.isViewReady,
    marqueeBox: marquee.marqueeBox,
    panX: view.panX,
    panY: view.panY,
    spaceHeld: view.spaceHeld,
    stageRef,
    viewportPanPointerId: view.viewportPanPointerId,
    viewportRef,
    zoom: view.zoom,
  };
}
