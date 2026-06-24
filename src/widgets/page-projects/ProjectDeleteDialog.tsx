import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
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

type ProjectDeleteDialogProps = {
  open: boolean;
  saving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
};

export const ProjectDeleteDialog = ({ open, saving, onOpenChange, onCancel, onConfirm }: ProjectDeleteDialogProps) => {
  const { t } = useLocale();

  const handleConfirm = useCallback(() => {
    trackUmamiEvent("project_delete_confirm", { source: "list" });
    onConfirm();
  }, [onConfirm]);

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className={APP_DIALOG_SHELL_CLASS} showCloseButton={false}>
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className={APP_DIALOG_TITLE_CLASS}>{t("deleteProjectConfirmTitle")}</DialogTitle>
          <DialogDescription className={APP_DIALOG_DESCRIPTION_CLASS}>
            {t("deleteProjectConfirmDescription")}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mx-auto flex w-full max-w-[420px] flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            className={`${APP_DIALOG_CANCEL_BUTTON_CLASS} flex-1`}
            disabled={saving}
            onClick={onCancel}
            type="button"
          >
            {t("cancel")}
          </button>
          <button
            aria-busy={saving || undefined}
            className={`${APP_DIALOG_DESTRUCTIVE_BUTTON_CLASS} flex-1`}
            disabled={saving}
            onClick={handleConfirm}
            type="button"
          >
            <PrimaryButtonContent loading={saving}>{t("delete")}</PrimaryButtonContent>
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
