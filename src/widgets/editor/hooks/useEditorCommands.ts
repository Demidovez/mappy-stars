import { type RefObject, useCallback, useMemo, useRef } from "react";

import {
  type EditorAction,
  type EditorElement,
  type EditorProject,
  type EditorState,
  type ElementType,
  nextDuplicateElementName,
} from "@/entities/project";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { createDebouncedUmamiTrack } from "@/shared/lib/umami-debounce";

import type { OnBackgroundFieldChange } from "../layout/editor-layout-types";
import type { PosterSizePresetId } from "@/shared/lib/export-credit-pricing";

const POSTER_BACKGROUND_FIELDS = new Set<string>(["color", "imageId", "imageVisible", "objectFit", "objectPosition"]);

function trackStarMapConfigPatch(
  patch: Record<string, unknown>,
  debounced: ReturnType<typeof createDebouncedUmamiTrack>,
): void {
  for (const key of Object.keys(patch)) {
    if (key === "date" || key === "time") {
      debounced.track("star_map_datetime_set");
    } else if (key === "lat" || key === "lon" || key === "locationLabel") {
      debounced.track("star_map_location_set");
    } else if (key === "shape") {
      // Discrete select — send immediately (not coalesced with color/opacity bursts)
      trackUmamiEvent("star_map_shape_change", { shape: patch[key] });
    } else if (key.startsWith("show")) {
      trackUmamiEvent("star_map_layer_toggle", { layer: key });
    } else if (key === "backgroundColor" || key === "starColor" || key === "mapTheme") {
      // mapTheme covers milky-way / grid color + opacity slider bursts
      debounced.track("star_map_color_change", { field: key });
    }
  }
}

/** Command handlers forwarded from the editor reducer to layout and inspector UI. */
export type EditorCommands = {
  handleBackgroundFieldChange: OnBackgroundFieldChange;
  handleAddElement: (elementType: ElementType) => void;
  handleConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  handleDuplicateLayer: (elementId: string) => void;
  handleElementChange: (elementId: string, patch: Partial<EditorElement>) => void;
  handleMoveElements: (moves: ReadonlyArray<{ elementId: string; x: number; y: number }>) => void;
  handleMoveLayerOrder: (activeIndex: number, overIndex: number) => void;
  handlePosterCanvasSizeChange: (width: number, height: number, posterSizePresetId: PosterSizePresetId) => void;
  handleProjectMetaPatched: (patch: Partial<Pick<EditorProject, "name" | "updatedAt">>) => void;
  handleRemoveLayer: (elementId: string) => void;
  handleRemoveSelected: () => void;
  handleRenameLayer: (elementId: string, name: string) => void;
  handleToggleLayerVisibility: (elementId: string) => void;
};

type EditorCommandsParams = {
  stateRef: RefObject<EditorState>;
  dispatchWithHistory: (action: EditorAction) => void;
};

/**
 * Thin element/project mutation commands that record history. Each forwards a single reducer
 * action; the ones that need the latest element read it from `stateRef`.
 */
export function useEditorCommands({ stateRef, dispatchWithHistory }: EditorCommandsParams): EditorCommands {
  const debouncedTrackRef = useRef(createDebouncedUmamiTrack());

  const handleDuplicateLayer = useCallback(
    (elementId: string) => {
      const el = stateRef.current.project.config.elements.find((e) => e.id === elementId);

      if (!el) {
        return;
      }

      trackUmamiEvent("layer_duplicate", { type: el.type });

      dispatchWithHistory({
        type: "duplicateElement",
        elementId,
        name: nextDuplicateElementName(el.name),
      });
    },
    [dispatchWithHistory, stateRef],
  );

  const handleRemoveLayer = useCallback(
    (elementId: string) => {
      trackUmamiEvent("layer_delete", { count: 1 });
      dispatchWithHistory({ type: "removeElement", elementId });
    },
    [dispatchWithHistory],
  );

  const handleToggleLayerVisibility = useCallback(
    (elementId: string) => {
      const el = stateRef.current.project.config.elements.find((e) => e.id === elementId);

      if (!el) {
        return;
      }

      const currentlyVisible = el.visible !== false;

      trackUmamiEvent("layer_visibility_toggle", { visible: !currentlyVisible });

      dispatchWithHistory({
        type: "updateElement",
        elementId,
        patch: { visible: !currentlyVisible },
      });

      if (currentlyVisible && stateRef.current.selectedElementIds.includes(elementId)) {
        dispatchWithHistory({
          type: "setSelection",
          elementIds: stateRef.current.selectedElementIds.filter((id) => id !== elementId),
        });
      }
    },
    [dispatchWithHistory, stateRef],
  );

  const handleProjectMetaPatched = useCallback(
    (patch: Partial<Pick<EditorProject, "name" | "updatedAt">>) => {
      dispatchWithHistory({ type: "patchProjectMeta", patch });
    },
    [dispatchWithHistory],
  );

  const handleAddElement = useCallback(
    (elementType: ElementType) => {
      trackUmamiEvent("element_add", { type: elementType });
      dispatchWithHistory({ type: "addElement", elementType });
    },
    [dispatchWithHistory],
  );

  const handleMoveLayerOrder = useCallback(
    (activeIndex: number, overIndex: number) => {
      trackUmamiEvent("layer_reorder");
      dispatchWithHistory({ type: "moveElementLayerOrder", activeIndex, overIndex });
    },
    [dispatchWithHistory],
  );

  const handleRenameLayer = useCallback(
    (elementId: string, name: string) => {
      trackUmamiEvent("layer_rename_save");
      dispatchWithHistory({ type: "updateElement", elementId, patch: { name } });
    },
    [dispatchWithHistory],
  );

  const handleMoveElements = useCallback(
    (moves: ReadonlyArray<{ elementId: string; x: number; y: number }>) => {
      dispatchWithHistory({ type: "moveElements", moves });
    },
    [dispatchWithHistory],
  );

  const handleRemoveSelected = useCallback(() => {
    trackUmamiEvent("layer_delete", { count: stateRef.current.selectedElementIds.length });
    dispatchWithHistory({ type: "removeElements", elementIds: stateRef.current.selectedElementIds });
  }, [dispatchWithHistory, stateRef]);

  const handleBackgroundFieldChange = useCallback<OnBackgroundFieldChange>(
    (field, value) => {
      if (POSTER_BACKGROUND_FIELDS.has(field)) {
        // Color / image-fit controls can fire many times per gesture
        debouncedTrackRef.current.track("poster_background_change", { field });
      }

      dispatchWithHistory({ type: "setBackgroundField", field, value });
    },
    [dispatchWithHistory],
  );

  const handlePosterCanvasSizeChange = useCallback(
    (width: number, height: number, posterSizePresetId: PosterSizePresetId) => {
      trackUmamiEvent("poster_size_change", { width, height });
      dispatchWithHistory({ type: "setCanvasSize", width, height, posterSizePresetId });
    },
    [dispatchWithHistory],
  );

  const handleElementChange = useCallback(
    (elementId: string, patch: Partial<EditorElement>) => {
      dispatchWithHistory({ type: "updateElement", elementId, patch });
    },
    [dispatchWithHistory],
  );

  const handleConfigChange = useCallback(
    (elementId: string, patch: Record<string, unknown>) => {
      const el = stateRef.current.project.config.elements.find((e) => e.id === elementId);

      if (el?.type === "star-map") {
        trackStarMapConfigPatch(patch, debouncedTrackRef.current);
      }

      dispatchWithHistory({ type: "updateConfig", elementId, patch });
    },
    [dispatchWithHistory, stateRef],
  );

  return useMemo(
    () => ({
      handleDuplicateLayer,
      handleRemoveLayer,
      handleToggleLayerVisibility,
      handleProjectMetaPatched,
      handleAddElement,
      handleMoveLayerOrder,
      handleRenameLayer,
      handleMoveElements,
      handleRemoveSelected,
      handleBackgroundFieldChange,
      handlePosterCanvasSizeChange,
      handleElementChange,
      handleConfigChange,
    }),
    [
      handleDuplicateLayer,
      handleRemoveLayer,
      handleToggleLayerVisibility,
      handleProjectMetaPatched,
      handleAddElement,
      handleMoveLayerOrder,
      handleRenameLayer,
      handleMoveElements,
      handleRemoveSelected,
      handleBackgroundFieldChange,
      handlePosterCanvasSizeChange,
      handleElementChange,
      handleConfigChange,
    ],
  );
}
