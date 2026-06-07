"use client";

import { type Dispatch, type SetStateAction, useCallback } from "react";

import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, Label } from "@/shared/ui";

type LayerRename = null | { draft: string; elementId: string };

type LayerRenameDialogProps = {
  layerRename: LayerRename;
  setLayerRename: Dispatch<SetStateAction<LayerRename>>;
  onRenameLayer: (elementId: string, name: string) => void;
  t: (key: string) => string;
};

export const LayerRenameDialog = ({ layerRename, setLayerRename, onRenameLayer, t }: LayerRenameDialogProps) => {
  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        setLayerRename(null);
      }
    },
    [setLayerRename],
  );

  const handleDraftChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setLayerRename((prev) => (prev ? { ...prev, draft: event.target.value } : prev));
    },
    [setLayerRename],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        event.preventDefault();

        const trimmed = layerRename?.draft.trim() ?? "";

        if (trimmed && layerRename) {
          onRenameLayer(layerRename.elementId, trimmed);
          setLayerRename(null);
        }
      }
    },
    [layerRename, onRenameLayer, setLayerRename],
  );

  const handleCancelClick = useCallback(() => {
    setLayerRename(null);
  }, [setLayerRename]);

  const handleSaveClick = useCallback(() => {
    const trimmed = layerRename?.draft.trim() ?? "";

    if (!trimmed || !layerRename) {
      return;
    }

    onRenameLayer(layerRename.elementId, trimmed);
    setLayerRename(null);
  }, [layerRename, onRenameLayer, setLayerRename]);

  return (
    <Dialog onOpenChange={handleOpenChange} open={layerRename !== null}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("renameLayerTitle")}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="editor-layer-rename-input">{t("layerName")}</Label>
          <Input
            id="editor-layer-rename-input"
            maxLength={120}
            onChange={handleDraftChange}
            onKeyDown={handleKeyDown}
            value={layerRename?.draft ?? ""}
          />
        </div>
        <DialogFooter>
          <Button onClick={handleCancelClick} type="button" variant="outline">
            {t("cancel")}
          </Button>
          <Button disabled={!(layerRename?.draft.trim() ?? "")} onClick={handleSaveClick} type="button">
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
