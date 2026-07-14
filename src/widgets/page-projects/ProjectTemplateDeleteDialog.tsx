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

type ProjectTemplateDeleteDialogProps = {
  error: null | string;
  open: boolean;
  saving: boolean;
  templateName?: string;
  onCancel: () => void;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
};

export const ProjectTemplateDeleteDialog = ({
  open,
  saving,
  error,
  templateName,
  onOpenChange,
  onCancel,
  onConfirm,
}: ProjectTemplateDeleteDialogProps) => {
  const handleConfirm = useCallback(() => {
    trackUmamiEvent("project_template_delete_confirm", { source: "list" });
    onConfirm();
  }, [onConfirm]);

  const trimmedName = templateName?.trim();

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className={APP_DIALOG_SHELL_CLASS} data-app-dialog>
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className={APP_DIALOG_TITLE_CLASS}>Delete this template?</DialogTitle>
          <DialogDescription className={APP_DIALOG_DESCRIPTION_CLASS}>
            {trimmedName
              ? `“${trimmedName}” will be removed from the public template list. `
              : "This template will be removed from the public template list. "}
            This cannot be undone.
          </DialogDescription>
        </DialogHeader>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <DialogFooter className="mx-auto flex w-full max-w-[420px] flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            className={`${APP_DIALOG_CANCEL_BUTTON_CLASS} flex-1`}
            disabled={saving}
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
          <button
            aria-busy={saving || undefined}
            className={`${APP_DIALOG_DESTRUCTIVE_BUTTON_CLASS} flex-1`}
            disabled={saving}
            onClick={handleConfirm}
            type="button"
          >
            <PrimaryButtonContent loading={saving}>Delete</PrimaryButtonContent>
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
