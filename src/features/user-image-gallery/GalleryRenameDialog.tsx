import { useCallback, useMemo } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { isValidDisplayNameBasename } from "@/shared/lib/sanitize-display-name";
import { trackUmamiEvent } from "@/shared/lib/umami";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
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

import { fileExtensionLabel } from "./image-helpers";

type GalleryRenameDialogProps = {
  mimeType: string;
  open: boolean;
  saving: boolean;
  value: string;
  onCancel: () => void;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
  onValueChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

export const GalleryRenameDialog = ({
  open,
  saving,
  value,
  mimeType,
  onOpenChange,
  onValueChange,
  onCancel,
  onSave,
}: GalleryRenameDialogProps) => {
  const { t } = useLocale();
  const extensionSuffix = fileExtensionLabel(mimeType);

  const validationError = useMemo(() => {
    if (!value.trim()) {
      return t("imageGalleryRenameEmptyError");
    }

    if (!isValidDisplayNameBasename(value)) {
      return t("imageGalleryRenameInvalidError");
    }

    return null;
  }, [t, value]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" && !validationError) {
        e.preventDefault();
        onSave();
      }
    },
    [onSave, validationError],
  );

  const handleSave = useCallback(() => {
    if (validationError) {
      return;
    }

    trackUmamiEvent("gallery_image_rename");
    onSave();
  }, [onSave, validationError]);

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className={APP_DIALOG_SHELL_CLASS} showCloseButton>
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className={APP_DIALOG_TITLE_CLASS}>{t("imageGalleryRenameTitle")}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-2">
          <Label className={APP_DIALOG_LABEL_CLASS} htmlFor="gallery-rename-input">
            {t("imageGalleryRenameLabel")}
          </Label>
          <div className="flex items-center gap-1">
            <Input
              className={APP_DIALOG_INPUT_CLASS}
              id="gallery-rename-input"
              onChange={onValueChange}
              onKeyDown={handleKeyDown}
              value={value}
            />
            <span className="shrink-0 text-[17px] font-medium text-muted-foreground">{extensionSuffix}</span>
          </div>
          {validationError ? <p className="text-sm text-destructive">{validationError}</p> : null}
        </div>

        <DialogFooter className="mx-auto flex w-full max-w-[420px] flex-col gap-3 sm:flex-row sm:justify-center">
          <button className={`${APP_DIALOG_CANCEL_BUTTON_CLASS} flex-1`} onClick={onCancel} type="button">
            {t("imageGalleryCancel")}
          </button>
          <button
            aria-busy={saving || undefined}
            className={`${APP_DIALOG_PRIMARY_BUTTON_CLASS} flex-1`}
            disabled={saving || Boolean(validationError)}
            onClick={handleSave}
            type="button"
          >
            <PrimaryButtonContent loading={saving}>{t("imageGalleryRenameSave")}</PrimaryButtonContent>
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
