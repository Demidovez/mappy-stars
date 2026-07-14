import Image from "next/image";
import { useCallback } from "react";

import { type ProjectTemplateSummary } from "@/shared/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle, PrimaryButtonContent, Skeleton } from "@/shared/ui";
import { APP_DIALOG_SHELL_CLASS, APP_DIALOG_TITLE_CLASS } from "@/widgets/header/app-dialog-styles";

type TemplatesPickerDialogProps = {
  createPending: boolean;
  isLoading: boolean;
  open: boolean;
  templates: ProjectTemplateSummary[];
  onCreateFromTemplate: (templateId: string) => void;
  onOpenChange: (open: boolean) => void;
};

export const TemplatesPickerDialog = ({
  open,
  isLoading,
  templates,
  createPending,
  onOpenChange,
  onCreateFromTemplate,
}: TemplatesPickerDialogProps) => {
  const handleTemplateClick = useCallback(
    (templateId: string) => {
      if (createPending) {
        return;
      }

      onCreateFromTemplate(templateId);
    },
    [createPending, onCreateFromTemplate],
  );

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className={`${APP_DIALOG_SHELL_CLASS} max-w-4xl`} data-app-dialog showCloseButton>
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className={APP_DIALOG_TITLE_CLASS}>New from Template</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton className="h-64 rounded-2xl" key={index} />
            ))}
          </div>
        ) : templates.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">No templates are available yet.</p>
        ) : (
          <div className="grid max-h-[min(70vh,640px)] gap-4 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((template) => (
              <button
                className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-left transition hover:border-foreground/20 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
                disabled={createPending}
                key={template.id}
                onClick={() => handleTemplateClick(template.id)}
                type="button"
              >
                <div className="relative aspect-[3/4] w-full bg-muted">
                  <Image
                    alt=""
                    className="object-cover"
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    src={template.thumbUrl}
                    unoptimized
                  />
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <h3 className="text-base font-semibold text-foreground">{template.name}</h3>
                  <p className="line-clamp-3 text-sm text-muted-foreground">{template.description}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {createPending ? (
          <div className="flex justify-center pt-2">
            <PrimaryButtonContent loading>Creating project…</PrimaryButtonContent>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};
