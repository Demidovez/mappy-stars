import { Loader2Icon } from "lucide-react";

import { useLocale } from "@/shared/lib/i18n";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui";

type GalleryDeleteDialogProps = {
  loading: boolean;
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
};

export const GalleryDeleteDialog = ({ open, loading, onOpenChange, onCancel, onConfirm }: GalleryDeleteDialogProps) => {
  const { t } = useLocale();

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md" showCloseButton>
        <DialogHeader>
          <DialogTitle>{t("imageGalleryDeleteConfirmTitle")}</DialogTitle>
          <DialogDescription>{t("imageGalleryDeleteConfirmDescription")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={onCancel} type="button" variant="outline">
            {t("imageGalleryCancel")}
          </Button>
          <Button disabled={loading} onClick={onConfirm} type="button" variant="destructive">
            {loading ? <Loader2Icon aria-hidden className="size-4 animate-spin" /> : null}
            {t("imageGalleryDeleteConfirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
