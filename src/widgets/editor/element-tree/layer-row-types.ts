import { type EditorElement } from "@/entities/project";

export type SortableLayerRowProps = {
  contextMenuOpen: boolean;
  dropdownMenuOpen: boolean;
  element: EditorElement;
  selectedElementIds: readonly string[];
  showDragHandle?: boolean;
  onContextMenuOpenChange: (open: boolean) => void;
  onDropdownMenuOpenChange: (open: boolean) => void;
  onDuplicateLayer: (elementId: string) => void;
  onOpenRename: (payload: { draft: string; elementId: string }) => void;
  onRemove: (elementId: string) => void;
  onSelect: (elementId: string, additive: boolean) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  registerLayerRowRef: (elementId: string, node: HTMLDivElement | null) => void;
  t: (key: string) => string;
};

export type LayerRowActions = {
  layerVisible: boolean;
  onDuplicate: () => void;
  onOpenRename: () => void;
  onRemove: () => void;
  onToggleVisibility: () => void;
  t: (key: string) => string;
};
