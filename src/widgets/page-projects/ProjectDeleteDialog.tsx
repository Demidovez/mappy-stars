import { useLocale } from "@/shared/lib/i18n";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui";

type ProjectDeleteDialogProps = {
  open: boolean;
  saving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
};

export const ProjectDeleteDialog = ({ open, saving, onOpenChange, onCancel, onConfirm }: ProjectDeleteDialogProps) => {
  const { t } = useLocale();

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
          <Button disabled={saving} onClick={onConfirm} type="button" variant="destructive">
            {saving ? "…" : t("delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
