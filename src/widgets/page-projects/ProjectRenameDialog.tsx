import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  PrimaryButtonContent,
} from "@/shared/ui";

type ProjectRenameDialogProps = {
  error: null | string;
  name: string;
  open: boolean;
  saving: boolean;
  onCancel: () => void;
  onNameChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
};

export const ProjectRenameDialog = ({
  open,
  saving,
  error,
  name,
  onOpenChange,
  onNameChange,
  onCancel,
  onSave,
}: ProjectRenameDialogProps) => {
  const { t } = useLocale();

  const handleSave = useCallback(() => {
    trackUmamiEvent("project_rename_save", { source: "list" });
    onSave();
  }, [onSave]);

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent showCloseButton={!saving}>
        <DialogHeader>
          <DialogTitle>{t("renameProject")}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="project-rename-input">{t("projectName")}</Label>
          <Input disabled={saving} id="project-rename-input" maxLength={120} onChange={onNameChange} value={name} />
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <Button disabled={saving} onClick={onCancel} type="button" variant="outline">
            {t("cancel")}
          </Button>
          <Button aria-busy={saving || undefined} disabled={!name.trim() || saving} onClick={handleSave} type="button">
            <PrimaryButtonContent loading={saving}>{t("save")}</PrimaryButtonContent>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
