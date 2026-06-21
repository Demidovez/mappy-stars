"use client";

import { useCallback } from "react";

import { trackUmamiEvent } from "@/shared/lib/umami";
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
  PrimaryButtonContent,
  Textarea,
} from "@/shared/ui";

type ProjectDescriptionDialogProps = {
  draft: string;
  error: null | string;
  open: boolean;
  saving: boolean;
  onCancel: () => void;
  onDraftChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
  t: (key: string) => string;
};

export const ProjectDescriptionDialog = ({
  open,
  draft,
  saving,
  error,
  onOpenChange,
  onDraftChange,
  onCancel,
  onSave,
  t,
}: ProjectDescriptionDialogProps) => {
  const handleSave = useCallback(() => {
    trackUmamiEvent("project_description_save", { source: "editor" });
    onSave();
  }, [onSave]);

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent showCloseButton={!saving}>
        <DialogHeader>
          <DialogTitle>{t("editProjectDescription")}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="editor-project-description-input">{t("projectDescription")}</Label>
          <Textarea
            disabled={saving}
            id="editor-project-description-input"
            maxLength={300}
            onChange={onDraftChange}
            rows={4}
            value={draft}
          />
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <Button disabled={saving} onClick={onCancel} type="button" variant="outline">
            {t("cancel")}
          </Button>
          <Button aria-busy={saving || undefined} disabled={saving} onClick={handleSave} type="button">
            <PrimaryButtonContent loading={saving}>{t("save")}</PrimaryButtonContent>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
