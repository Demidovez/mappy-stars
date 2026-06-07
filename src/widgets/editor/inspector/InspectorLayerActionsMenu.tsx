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
  t: (key: string) => string;
  onDuplicateLayer: (elementId: string) => void;
  onRemoveLayer: (elementId: string) => void;
  onToggleLayerVisibility: (elementId: string) => void;
  onOpenLayerRename: (payload: { elementId: string; draft: string }) => void;
};

export function InspectorLayerActionsMenu({
  element,
  t,
  onDuplicateLayer,
  onRemoveLayer,
  onToggleLayerVisibility,
  onOpenLayerRename,
}: InspectorLayerActionsMenuProps) {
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
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground"
          aria-label={t("layerActionsMenuAriaLabel")}
        >
          <EllipsisVerticalIcon className="size-4" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuItem onSelect={handleDuplicate}>
          <Copy className="size-4" aria-hidden />
          {t("duplicateLayer")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleRename}>
          <PencilLine className="size-4" aria-hidden />
          {t("renameLayer")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleToggleVisibility}>
          {layerVisible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          {layerVisible ? t("layerHideFromCanvas") : t("layerShowOnCanvas")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={handleRemove}>
          <Trash2 className="size-4" aria-hidden />
          {t("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
