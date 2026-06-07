import { Copy, EllipsisVerticalIcon, Eye, EyeOff, PencilLine, Trash2 } from "lucide-react";
import { useCallback } from "react";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui";

import type { EditorElement } from "@/entities/project";

type InspectorLayerActionsMenuProps = {
  element: EditorElement;
  onDuplicateLayer: (elementId: string) => void;
  onOpenLayerRename: (payload: { draft: string; elementId: string }) => void;
  onRemoveLayer: (elementId: string) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  t: (key: string) => string;
};

export const InspectorLayerActionsMenu = ({
  element,
  t,
  onDuplicateLayer,
  onRemoveLayer,
  onToggleLayerVisibility,
  onOpenLayerRename,
}: InspectorLayerActionsMenuProps) => {
  const layerVisible = element.visible !== false;

  const handleDuplicate = useCallback(() => {
    onDuplicateLayer(element.id);
  }, [onDuplicateLayer, element.id]);

  const handleRename = useCallback(() => {
    onOpenLayerRename({ elementId: element.id, draft: element.name });
  }, [onOpenLayerRename, element.id, element.name]);

  const handleToggleVisibility = useCallback(() => {
    onToggleLayerVisibility(element.id);
  }, [onToggleLayerVisibility, element.id]);

  const handleRemove = useCallback(() => {
    onRemoveLayer(element.id);
  }, [onRemoveLayer, element.id]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={t("layerActionsMenuAriaLabel")}
          className="size-8 shrink-0 text-muted-foreground"
          size="icon"
          type="button"
          variant="ghost"
        >
          <EllipsisVerticalIcon aria-hidden className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuItem onSelect={handleDuplicate}>
          <Copy aria-hidden className="size-4" />
          {t("duplicateLayer")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleRename}>
          <PencilLine aria-hidden className="size-4" />
          {t("renameLayer")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleToggleVisibility}>
          {layerVisible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
          {layerVisible ? t("layerHideFromCanvas") : t("layerShowOnCanvas")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleRemove} variant="destructive">
          <Trash2 aria-hidden className="size-4" />
          {t("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
