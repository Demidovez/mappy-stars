import { type RefObject, useCallback } from "react";

import {
  type EditorAction,
  type EditorElement,
  type EditorProject,
  type EditorState,
  type ElementType,
  nextDuplicateElementName,
} from "@/entities/project";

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
  const handleDuplicateLayer = useCallback(
    (elementId: string) => {
      const el = stateRef.current.project.elements.find((e) => e.id === elementId);

      if (!el) {
        return;
      }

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
      dispatchWithHistory({ type: "addElement", elementType, locale });
    },
    [dispatchWithHistory, locale],
  );

  const handleMoveLayerOrder = useCallback(
    (activeIndex: number, overIndex: number) => {
      dispatchWithHistory({ type: "moveElementLayerOrder", activeIndex, overIndex });
    },
    [dispatchWithHistory],
  );

  const handleRenameLayer = useCallback(
    (elementId: string, name: string) => {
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
      dispatchWithHistory({ type: "setProjectField", field, value });
    },
    [dispatchWithHistory],
  );

  const handlePosterCanvasSizeChange = useCallback(
    (posterWidth: number, posterHeight: number) => {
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
      dispatchWithHistory({ type: "updateConfig", elementId, patch });
    },
    [dispatchWithHistory],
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
