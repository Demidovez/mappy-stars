import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  PrimaryButtonContent,
} from "@/shared/ui";
import {
  APP_DIALOG_CANCEL_BUTTON_CLASS,
  APP_DIALOG_INPUT_CLASS,
  APP_DIALOG_LABEL_CLASS,
  APP_DIALOG_PRIMARY_BUTTON_CLASS,
  APP_DIALOG_SHELL_CLASS,
  APP_DIALOG_TITLE_CLASS,
} from "@/widgets/header/app-dialog-styles";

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

  const canSave = Boolean(name.trim()) && !saving;

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter" && canSave) {
        event.preventDefault();
        handleSave();
      }
    },
    [canSave, handleSave],
  );

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className={APP_DIALOG_SHELL_CLASS} showCloseButton={false}>
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className={APP_DIALOG_TITLE_CLASS}>{t("renameProject")}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-2 text-left">
          <label className={APP_DIALOG_LABEL_CLASS} htmlFor="project-rename-input">
            {t("projectName")}
          </label>
          <Input
            className={APP_DIALOG_INPUT_CLASS}
            disabled={saving}
            id="project-rename-input"
            maxLength={120}
            onChange={onNameChange}
            onKeyDown={handleKeyDown}
            value={name}
          />
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <DialogFooter className="mx-auto flex w-full max-w-[420px] flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            className={`${APP_DIALOG_CANCEL_BUTTON_CLASS} flex-1`}
            disabled={saving}
            onClick={onCancel}
            type="button"
          >
            {t("cancel")}
          </button>
          <button
            aria-busy={saving || undefined}
            className={`${APP_DIALOG_PRIMARY_BUTTON_CLASS} flex-1`}
            disabled={!name.trim() || saving}
            onClick={handleSave}
            type="button"
          >
            <PrimaryButtonContent loading={saving}>{t("save")}</PrimaryButtonContent>
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
