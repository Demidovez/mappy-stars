"use client";

import { type Dispatch, type SetStateAction, useCallback } from "react";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  PrimaryButtonContent,
} from "@/shared/ui";
import {
  APP_DIALOG_CANCEL_BUTTON_CLASS,
  APP_DIALOG_INPUT_CLASS,
  APP_DIALOG_LABEL_CLASS,
  APP_DIALOG_PRIMARY_BUTTON_CLASS,
  APP_DIALOG_SHELL_CLASS,
  APP_DIALOG_TITLE_CLASS,
} from "@/widgets/header/app-dialog-styles";

type LayerRename = null | { draft: string; elementId: string };

type LayerRenameDialogProps = {
  layerRename: LayerRename;
  setLayerRename: Dispatch<SetStateAction<LayerRename>>;
  onRenameLayer: (elementId: string, name: string) => void;
  t: (key: string) => string;
};

export const LayerRenameDialog = ({ layerRename, setLayerRename, onRenameLayer, t }: LayerRenameDialogProps) => {
  const trimmedDraft = layerRename?.draft.trim() ?? "";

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

  const handleSave = useCallback(() => {
    if (!trimmedDraft || !layerRename) {
      return;
    }

    onRenameLayer(layerRename.elementId, trimmedDraft);
    setLayerRename(null);
  }, [layerRename, onRenameLayer, setLayerRename, trimmedDraft]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        event.preventDefault();
        handleSave();
      }
    },
    [handleSave],
  );

  const handleCancelClick = useCallback(() => {
    setLayerRename(null);
  }, [setLayerRename]);

  return (
    <Dialog onOpenChange={handleOpenChange} open={layerRename !== null}>
      <DialogContent className={APP_DIALOG_SHELL_CLASS} showCloseButton={false}>
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className={APP_DIALOG_TITLE_CLASS}>{t("renameLayer")}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-2 text-left">
          <label className={APP_DIALOG_LABEL_CLASS} htmlFor="editor-layer-rename-input">
            {t("layerName")}
          </label>
          <Input
            className={APP_DIALOG_INPUT_CLASS}
            id="editor-layer-rename-input"
            maxLength={120}
            onChange={handleDraftChange}
            onKeyDown={handleKeyDown}
            value={layerRename?.draft ?? ""}
          />
        </div>

        <DialogFooter className="mx-auto flex w-full max-w-[420px] flex-col gap-3 sm:flex-row sm:justify-center">
          <button className={`${APP_DIALOG_CANCEL_BUTTON_CLASS} flex-1`} onClick={handleCancelClick} type="button">
            {t("cancel")}
          </button>
          <button
            className={`${APP_DIALOG_PRIMARY_BUTTON_CLASS} flex-1`}
            disabled={!trimmedDraft}
            onClick={handleSave}
            type="button"
          >
            <PrimaryButtonContent loading={false}>{t("save")}</PrimaryButtonContent>
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
