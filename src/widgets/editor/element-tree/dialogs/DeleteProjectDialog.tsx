"use client";

import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui";

type DeleteProjectDialogProps = {
  error: null | string;
  open: boolean;
  saving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  t: (key: string) => string;
};

export const DeleteProjectDialog = ({
  open,
  saving,
  error,
  onOpenChange,
  onCancel,
  onConfirm,
  t,
}: DeleteProjectDialogProps) => {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent showCloseButton={!saving}>
        <DialogHeader>
          <DialogTitle>{t("deleteProjectConfirmTitle")}</DialogTitle>
          <DialogDescription>{t("deleteProjectConfirmDescription")}</DialogDescription>
        </DialogHeader>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <Button disabled={saving} onClick={onCancel} type="button" variant="outline">
            {t("cancel")}
          </Button>
          <Button disabled={saving} onClick={onConfirm} type="button" variant="destructive">
            {saving ? "…" : t("delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
