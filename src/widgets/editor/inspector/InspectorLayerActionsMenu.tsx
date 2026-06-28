import { Copy, Eye, EyeOff, PencilLine, Settings, Trash2 } from "lucide-react";
import { useCallback } from "react";

import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/shared/ui";
import {
  APP_DROPDOWN_CONTENT_CLASS,
  APP_DROPDOWN_DESTRUCTIVE_MENU_ITEM_CLASS,
  APP_DROPDOWN_MENU_ITEM_CLASS,
} from "@/widgets/header/app-dropdown-styles";

import { INSPECTOR_LAYER_HEADER_ICON_BUTTON_CLASS } from "./inspector-panel-header-styles";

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
          className={INSPECTOR_LAYER_HEADER_ICON_BUTTON_CLASS}
          size="icon"
          type="button"
          variant="ghost"
        >
          <Settings aria-hidden className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={APP_DROPDOWN_CONTENT_CLASS} sideOffset={8}>
        <DropdownMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={handleDuplicate}>
          <Copy aria-hidden className="size-4" />
          {t("duplicateLayer")}
        </DropdownMenuItem>
        <DropdownMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={handleRename}>
          <PencilLine aria-hidden className="size-4" />
          {t("renameLayer")}
        </DropdownMenuItem>
        <DropdownMenuItem className={APP_DROPDOWN_MENU_ITEM_CLASS} onSelect={handleToggleVisibility}>
          {layerVisible ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
          {layerVisible ? t("layerHideFromCanvas") : t("layerShowOnCanvas")}
        </DropdownMenuItem>
        <DropdownMenuItem
          className={APP_DROPDOWN_DESTRUCTIVE_MENU_ITEM_CLASS}
          onSelect={handleRemove}
          variant="destructive"
        >
          <Trash2 aria-hidden className="size-4" />
          {t("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
