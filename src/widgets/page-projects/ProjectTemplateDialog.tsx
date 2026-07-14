import { useCallback } from "react";

import { trackUmamiEvent } from "@/shared/lib/umami";
import {
  Checkbox,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  PrimaryButtonContent,
  Textarea,
} from "@/shared/ui";
import {
  APP_DIALOG_CANCEL_BUTTON_CLASS,
  APP_DIALOG_DESTRUCTIVE_BUTTON_CLASS,
  APP_DIALOG_INPUT_CLASS,
  APP_DIALOG_LABEL_CLASS,
  APP_DIALOG_PRIMARY_BUTTON_CLASS,
  APP_DIALOG_SHELL_CLASS,
  APP_DIALOG_TITLE_CLASS,
} from "@/widgets/header/app-dialog-styles";

type ProjectTemplateDialogMode = "set" | "update";

type ProjectTemplateDialogProps = {
  description: string;
  disabled: boolean;
  error: null | string;
  mode: ProjectTemplateDialogMode;
  name: string;
  open: boolean;
  saving: boolean;
  onCancel: () => void;
  onDelete: () => void;
  onDescriptionChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onDisabledChange: (checked: boolean) => void;
  onNameChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
};

export const ProjectTemplateDialog = ({
  open,
  saving,
  error,
  mode,
  name,
  description,
  disabled,
  onOpenChange,
  onNameChange,
  onDescriptionChange,
  onDisabledChange,
  onCancel,
  onDelete,
  onSave,
}: ProjectTemplateDialogProps) => {
  const isUpdate = mode === "update";
  const title = isUpdate ? "Update Template" : "Set as Template";
  const saveLabel = isUpdate ? "Update" : "Set";
  const canSave = Boolean(name.trim()) && Boolean(description.trim()) && !saving;

  const handleSave = useCallback(() => {
    trackUmamiEvent(isUpdate ? "project_template_update_save" : "project_template_set_save", { source: "list" });
    onSave();
  }, [isUpdate, onSave]);

  const handleDelete = useCallback(() => {
    trackUmamiEvent("project_template_delete_confirm", { source: "list" });
    onDelete();
  }, [onDelete]);

  const handleDisabledChange = useCallback(
    (checked: "indeterminate" | boolean) => {
      onDisabledChange(checked === true);
    },
    [onDisabledChange],
  );

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className={APP_DIALOG_SHELL_CLASS} data-app-dialog showCloseButton={false}>
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className={APP_DIALOG_TITLE_CLASS}>{title}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 text-left">
          <div className="flex flex-col gap-2">
            <label className={APP_DIALOG_LABEL_CLASS} htmlFor="project-template-name-input">
              Template name
            </label>
            <Input
              className={APP_DIALOG_INPUT_CLASS}
              disabled={saving}
              id="project-template-name-input"
              maxLength={120}
              onChange={onNameChange}
              value={name}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className={APP_DIALOG_LABEL_CLASS} htmlFor="project-template-description-input">
              Description
            </label>
            <Textarea
              className={APP_DIALOG_INPUT_CLASS}
              disabled={saving}
              id="project-template-description-input"
              maxLength={2000}
              onChange={onDescriptionChange}
              rows={4}
              value={description}
            />
          </div>

          {isUpdate ? (
            <div className="flex items-center gap-2">
              <Checkbox
                checked={disabled}
                disabled={saving}
                id="project-template-disabled-input"
                onCheckedChange={handleDisabledChange}
              />
              <Label className="text-sm font-normal" htmlFor="project-template-disabled-input">
                Disabled (hidden from users)
              </Label>
            </div>
          ) : null}
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <DialogFooter className="mx-auto flex w-full max-w-[420px] flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            className={`${APP_DIALOG_CANCEL_BUTTON_CLASS} flex-1`}
            disabled={saving}
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>

          {isUpdate ? (
            <button
              aria-busy={saving || undefined}
              className={`${APP_DIALOG_DESTRUCTIVE_BUTTON_CLASS} flex-1`}
              disabled={saving}
              onClick={handleDelete}
              type="button"
            >
              <PrimaryButtonContent loading={saving}>Delete</PrimaryButtonContent>
            </button>
          ) : null}

          <button
            aria-busy={saving || undefined}
            className={`${APP_DIALOG_PRIMARY_BUTTON_CLASS} flex-1`}
            disabled={!canSave}
            onClick={handleSave}
            type="button"
          >
            <PrimaryButtonContent loading={saving}>{saveLabel}</PrimaryButtonContent>
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
