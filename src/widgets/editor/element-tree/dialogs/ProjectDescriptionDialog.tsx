"use client";

import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Label, Textarea } from "@/shared/ui";

type ProjectDescriptionDialogProps = {
  open: boolean;
  draft: string;
  saving: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
  onDraftChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onCancel: () => void;
  onSave: () => void;
  t: (key: string) => string;
};

export function ProjectDescriptionDialog({
  open,
  draft,
  saving,
  error,
  onOpenChange,
  onDraftChange,
  onCancel,
  onSave,
  t,
}: ProjectDescriptionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={!saving}>
        <DialogHeader>
          <DialogTitle>{t("editProjectDescription")}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="editor-project-description-input">{t("projectDescription")}</Label>
          <Textarea
            id="editor-project-description-input"
            rows={4}
            value={draft}
            onChange={onDraftChange}
            maxLength={300}
            disabled={saving}
          />
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={saving} onClick={onCancel}>
            {t("cancel")}
          </Button>
          <Button type="button" disabled={saving} onClick={onSave}>
            {saving ? "…" : t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
