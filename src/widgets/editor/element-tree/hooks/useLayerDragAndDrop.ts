import {
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useCallback, useEffect, useMemo, useState } from "react";

import { type EditorElement, normalizeElementsOrder } from "@/entities/project";

type LayerDragAndDropParams = {
  elements: EditorElement[];
  touchFriendlyDrag?: boolean;
  onMoveLayerOrder: (activeIndex: number, overIndex: number) => void;
  onSelect: (elementId: string, additive: boolean) => void;
  onLayerOrderDragActiveIdChange?: (elementId: null | string) => void;
  onLayerOrderDragChange?: (active: boolean) => void;
  onLayerOrderPreviewChange?: (elements: EditorElement[] | null) => void;
};

/**
 * Owns the layer-list drag-and-drop: sensors, the active drag element, and the dnd-kit handlers
 * (including the live reorder preview the canvas uses for its 3D stack effect).
 */
export function useLayerDragAndDrop({
  elements,
  onSelect,
  onMoveLayerOrder,
  onLayerOrderDragChange,
  onLayerOrderPreviewChange,
  onLayerOrderDragActiveIdChange,
  touchFriendlyDrag = false,
}: LayerDragAndDropParams) {
  const [activeDragId, setActiveDragId] = useState<null | string>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: touchFriendlyDrag ? { delay: 200, tolerance: 5 } : { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const layerIds = useMemo(() => elements.map((e) => e.id), [elements]);

  const handleLayerDragStart = useCallback(
    (event: DragStartEvent) => {
      const id = String(event.active.id);

      onSelect(id, false);
      setActiveDragId(id);
      onLayerOrderDragChange?.(true);
      onLayerOrderDragActiveIdChange?.(id);
      onLayerOrderPreviewChange?.(null);
    },
    [onSelect, onLayerOrderDragChange, onLayerOrderDragActiveIdChange, onLayerOrderPreviewChange],
  );

  const handleLayerDragOver = useCallback(
    (event: DragOverEvent) => {
      if (!onLayerOrderPreviewChange) {
        return;
      }

      const activeId = String(event.active.id);
      const overId = event.over?.id !== undefined ? String(event.over.id) : null;

      if (overId === null || activeId === overId) {
        onLayerOrderPreviewChange(null);

        return;
      }

      const oldIndex = elements.findIndex((e) => e.id === activeId);
      const newIndex = elements.findIndex((e) => e.id === overId);

      if (oldIndex < 0 || newIndex < 0) {
        onLayerOrderPreviewChange(null);

        return;
      }

      const preview = normalizeElementsOrder(arrayMove([...elements], oldIndex, newIndex));

      onLayerOrderPreviewChange(preview);
    },
    [elements, onLayerOrderPreviewChange],
  );

  const handleLayerDragEnd = useCallback(
    (event: DragEndEvent) => {
      setActiveDragId(null);
      onLayerOrderDragChange?.(false);
      onLayerOrderDragActiveIdChange?.(null);
      onLayerOrderPreviewChange?.(null);

      const { active, over } = event;

      if (!over || active.id === over.id) {
        return;
      }

      const oldIndex = elements.findIndex((e) => e.id === active.id);
      const newIndex = elements.findIndex((e) => e.id === over.id);

      if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) {
        return;
      }

      onMoveLayerOrder(oldIndex, newIndex);
    },
    [elements, onMoveLayerOrder, onLayerOrderDragChange, onLayerOrderDragActiveIdChange, onLayerOrderPreviewChange],
  );

  const handleLayerDragCancel = useCallback(() => {
    setActiveDragId(null);
    onLayerOrderDragChange?.(false);
    onLayerOrderDragActiveIdChange?.(null);
    onLayerOrderPreviewChange?.(null);
  }, [onLayerOrderDragChange, onLayerOrderDragActiveIdChange, onLayerOrderPreviewChange]);

  useEffect(() => {
    if (activeDragId === null) {
      return;
    }

    const previous = document.body.style.cursor;

    document.body.style.cursor = "grabbing";

    return () => {
      document.body.style.cursor = previous;
    };
  }, [activeDragId]);

  const activeDragElement = useMemo(
    () => (activeDragId === null ? null : (elements.find((e) => e.id === activeDragId) ?? null)),
    [activeDragId, elements],
  );

  return {
    sensors,
    layerIds,
    activeDragElement,
    handleLayerDragStart,
    handleLayerDragOver,
    handleLayerDragEnd,
    handleLayerDragCancel,
  };
}
