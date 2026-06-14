import { type RefObject, useCallback, useRef } from "react";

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

const POSTER_BACKGROUND_FIELDS = new Set<string>([
  "backgroundColor",
  "posterBackgroundImageVisible",
  "posterBackgroundObjectFit",
  "posterBackgroundObjectPosition",
  "posterBackgroundUserImageId",
]);

function trackStarMapConfigPatch(
  patch: Record<string, unknown>,
  debounced: ReturnType<typeof createDebouncedUmamiTrack>,
): void {
  for (const key of Object.keys(patch)) {
    if (key === "date" || key === "time") {
      debounced.track("star_map_datetime_set");
    } else if (key === "lat" || key === "lon") {
      debounced.track("star_map_location_set");
    } else if (key === "shape") {
      debounced.track("star_map_shape_change", { shape: patch[key] });
    } else if (key.startsWith("show")) {
      debounced.track("star_map_layer_toggle", { layer: key });
    } else if (key === "backgroundColor" || key === "starColor" || key === "mapTheme") {
      debounced.track("star_map_color_change", { field: key });
    }
  }
}

/** Locale accepted by the `addElement` reducer action (avoids guessing the i18n export). */
type AddElementLocale = Extract<EditorAction, { type: "addElement" }>["locale"];

type EditorCommandsParams = {
  locale: AddElementLocale;
  stateRef: RefObject<EditorState>;
  dispatchWithHistory: (action: EditorAction) => void;
};

/**
 * Thin element/project mutation commands that record history. Each forwards a single reducer
 * action; the ones that need the latest element read it from `stateRef`.
 */
export function useEditorCommands({ stateRef, dispatchWithHistory, locale }: EditorCommandsParams) {
  const starMapConfigTrackRef = useRef(createDebouncedUmamiTrack());

  const handleDuplicateLayer = useCallback(
    (elementId: string) => {
      const el = stateRef.current.project.elements.find((e) => e.id === elementId);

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
      const el = stateRef.current.project.elements.find((e) => e.id === elementId);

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
    (patch: Partial<Pick<EditorProject, "description" | "name" | "updatedAt">>) => {
      dispatchWithHistory({ type: "patchProjectMeta", patch });
    },
    [dispatchWithHistory],
  );

  const handleAddElement = useCallback(
    (elementType: ElementType) => {
      trackUmamiEvent("element_add", { type: elementType });
      dispatchWithHistory({ type: "addElement", elementType, locale });
    },
    [dispatchWithHistory, locale],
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

  const handleProjectFieldChange = useCallback(
    (
      field: keyof Pick<
        EditorProject,
        | "backgroundColor"
        | "posterBackgroundImageVisible"
        | "posterBackgroundObjectFit"
        | "posterBackgroundObjectPosition"
        | "posterBackgroundUserImageId"
        | "posterHeight"
        | "posterWidth"
      >,
      value: boolean | null | number | string,
    ) => {
      if (POSTER_BACKGROUND_FIELDS.has(field)) {
        trackUmamiEvent("poster_background_change", { field });
      }

      dispatchWithHistory({ type: "setProjectField", field, value });
    },
    [dispatchWithHistory],
  );

  const handlePosterCanvasSizeChange = useCallback(
    (posterWidth: number, posterHeight: number) => {
      trackUmamiEvent("poster_size_change", { width: posterWidth, height: posterHeight });
      dispatchWithHistory({ type: "setPosterCanvasSize", posterWidth, posterHeight });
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
      const el = stateRef.current.project.elements.find((e) => e.id === elementId);

      if (el?.type === "star-map") {
        trackStarMapConfigPatch(patch, starMapConfigTrackRef.current);
      }

      dispatchWithHistory({ type: "updateConfig", elementId, patch });
    },
    [dispatchWithHistory, stateRef],
  );

  return {
    handleDuplicateLayer,
    handleRemoveLayer,
    handleToggleLayerVisibility,
    handleProjectMetaPatched,
    handleAddElement,
    handleMoveLayerOrder,
    handleRenameLayer,
    handleMoveElements,
    handleRemoveSelected,
    handleProjectFieldChange,
    handlePosterCanvasSizeChange,
    handleElementChange,
    handleConfigChange,
  };
}
