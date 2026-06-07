import { Loader2Icon } from "lucide-react";
import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, Label } from "@/shared/ui";

type GalleryRenameDialogProps = {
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
  onOpenChange,
  onValueChange,
  onCancel,
  onSave,
}: GalleryRenameDialogProps) => {
  const { t } = useLocale();

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        onSave();
      }
    },
    [onSave],
  );

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md" showCloseButton>
        <DialogHeader>
          <DialogTitle>{t("imageGalleryRenameTitle")}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-2 py-2">
          <Label htmlFor="gallery-rename-input">{t("imageGalleryRenameLabel")}</Label>
          <Input
            id="gallery-rename-input"
            maxLength={255}
            onChange={onValueChange}
            onKeyDown={handleKeyDown}
            value={value}
          />
        </div>
        <DialogFooter>
          <Button onClick={onCancel} type="button" variant="outline">
            {t("imageGalleryCancel")}
          </Button>
          <Button disabled={saving} onClick={onSave} type="button">
            {saving ? <Loader2Icon aria-hidden className="size-4 animate-spin" /> : null}
            {t("imageGalleryRenameSave")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
