import { useLocale } from "@/shared/lib/i18n";
import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, Label } from "@/shared/ui";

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
          <Button disabled={!name.trim() || saving} onClick={onSave} type="button">
            {saving ? "…" : t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
