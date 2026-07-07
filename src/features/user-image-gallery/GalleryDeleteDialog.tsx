import { useCallback } from "react";

import { trackUmamiEvent } from "@/shared/lib/umami";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  PrimaryButtonContent,
} from "@/shared/ui";
import {
  APP_DIALOG_CANCEL_BUTTON_CLASS,
  APP_DIALOG_DESCRIPTION_CLASS,
  APP_DIALOG_DESTRUCTIVE_BUTTON_CLASS,
  APP_DIALOG_SHELL_CLASS,
  APP_DIALOG_TITLE_CLASS,
} from "@/widgets/header/app-dialog-styles";

type GalleryDeleteDialogProps = {
  loading: boolean;
  open: boolean;
  imageName?: string;
  onCancel: () => void;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
};

export const GalleryDeleteDialog = ({
  open,
  loading,
  imageName,
  onOpenChange,
  onCancel,
  onConfirm,
}: GalleryDeleteDialogProps) => {
  const handleConfirm = useCallback(() => {
    trackUmamiEvent("gallery_image_delete");
    onConfirm();
  }, [onConfirm]);

  const trimmedName = imageName?.trim();

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className={APP_DIALOG_SHELL_CLASS} data-app-dialog showCloseButton={false}>
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className={APP_DIALOG_TITLE_CLASS}>Delete image?</DialogTitle>
          <DialogDescription className={APP_DIALOG_DESCRIPTION_CLASS}>
            {trimmedName ? `“${trimmedName}” will be permanently deleted. ` : ""}This cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mx-auto flex w-full max-w-[420px] flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            className={`${APP_DIALOG_CANCEL_BUTTON_CLASS} flex-1`}
            disabled={loading}
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
          <button
            aria-busy={loading || undefined}
            className={`${APP_DIALOG_DESTRUCTIVE_BUTTON_CLASS} flex-1`}
            disabled={loading}
            onClick={handleConfirm}
            type="button"
          >
            <PrimaryButtonContent loading={loading}>Delete</PrimaryButtonContent>
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
