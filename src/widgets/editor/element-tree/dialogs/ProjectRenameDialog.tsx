"use client";

import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, Label } from "@/shared/ui";

type ProjectRenameDialogProps = {
  open: boolean;
  name: string;
  saving: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
  onNameChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onCancel: () => void;
  onSave: () => void;
  t: (key: string) => string;
};

export function ProjectRenameDialog({
  open,
  name,
  saving,
  error,
  onOpenChange,
  onNameChange,
  onCancel,
  onSave,
  t,
}: ProjectRenameDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={!saving}>
        <DialogHeader>
          <DialogTitle>{t("renameProject")}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="editor-project-rename-input">{t("projectName")}</Label>
          <Input
            id="editor-project-rename-input"
            value={name}
            onChange={onNameChange}
            maxLength={120}
            disabled={saving}
          />
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={saving} onClick={onCancel}>
            {t("cancel")}
          </Button>
          <Button type="button" disabled={!name.trim() || saving} onClick={onSave}>
            {saving ? "…" : t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
