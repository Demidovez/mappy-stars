import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  PrimaryButtonContent,
} from "@/shared/ui";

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
      <DialogContent showCloseButton={!saving}>
        <DialogHeader>
          <DialogTitle>{t("deleteProjectConfirmTitle")}</DialogTitle>
          <DialogDescription>{t("deleteProjectConfirmDescription")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button disabled={saving} onClick={onCancel} type="button" variant="outline">
            {t("cancel")}
          </Button>
          <Button
            aria-busy={saving || undefined}
            disabled={saving}
            onClick={handleConfirm}
            type="button"
            variant="destructive"
          >
            <PrimaryButtonContent loading={saving}>{t("delete")}</PrimaryButtonContent>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
