"use client";

import { useCallback } from "react";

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
  const handleConfirm = useCallback(() => {
    trackUmamiEvent("project_delete_confirm", { source: "editor" });
    onConfirm();
  }, [onConfirm]);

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
