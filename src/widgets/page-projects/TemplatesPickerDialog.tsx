import { type ReactNode, useCallback, useState } from "react";

import { type ProjectTemplateSummary } from "@/shared/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  ImagePreviewLightbox,
  PrimaryButtonContent,
  SimpleBarScroll,
} from "@/shared/ui";
import { APP_DIALOG_TEMPLATE_PICKER_SHELL_CLASS, APP_DIALOG_TITLE_CLASS } from "@/widgets/header/app-dialog-styles";

import { TEMPLATE_PICKER_GRID_CLASS, TEMPLATE_PICKER_SCROLL_CLASS } from "./template-picker-grid";
import { TemplatePickerCard } from "./TemplatePickerCard";
import { TemplatePickerCardSkeleton } from "./TemplatePickerCardSkeleton";

type TemplatesPickerDialogProps = {
  createPending: boolean;
  isLoading: boolean;
  open: boolean;
  templates: ProjectTemplateSummary[];
  onCreateFromTemplate: (templateId: string) => void;
  onOpenChange: (open: boolean) => void;
};

const TEMPLATE_PICKER_SKELETON_COUNT = 4;

const TemplatePickerGridScroll = ({ children }: { children: ReactNode }) => (
  <SimpleBarScroll className={TEMPLATE_PICKER_SCROLL_CLASS}>
    <div className={TEMPLATE_PICKER_GRID_CLASS}>{children}</div>
  </SimpleBarScroll>
);

export const TemplatesPickerDialog = ({
  open,
  isLoading,
  templates,
  createPending,
  onOpenChange,
  onCreateFromTemplate,
}: TemplatesPickerDialogProps) => {
  const [lightboxSrc, setLightboxSrc] = useState<null | string>(null);

  const handleOpenPreview = useCallback((previewUrl: string) => {
    setLightboxSrc(previewUrl);
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxSrc(null);
  }, []);

  const handleUseTemplate = useCallback(
    (templateId: string) => {
      if (createPending) {
        return;
      }

      onCreateFromTemplate(templateId);
    },
    [createPending, onCreateFromTemplate],
  );

  return (
    <>
      <Dialog onOpenChange={onOpenChange} open={open}>
        <DialogContent
          className={APP_DIALOG_TEMPLATE_PICKER_SHELL_CLASS}
          closeButtonClassName="top-5 right-10 sm:right-14"
          data-app-dialog
        >
          <DialogHeader className="shrink-0 gap-4 text-center sm:text-left">
            <DialogTitle className={APP_DIALOG_TITLE_CLASS}>New from template</DialogTitle>
          </DialogHeader>

          {isLoading ? (
            <TemplatePickerGridScroll>
              {Array.from({ length: TEMPLATE_PICKER_SKELETON_COUNT }, (_, index) => (
                <TemplatePickerCardSkeleton key={index} />
              ))}
            </TemplatePickerGridScroll>
          ) : templates.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground">No templates are available yet.</p>
          ) : (
            <TemplatePickerGridScroll>
              {templates.map((template) => (
                <TemplatePickerCard
                  createPending={createPending}
                  key={template.id}
                  onOpenPreview={handleOpenPreview}
                  onUseTemplate={handleUseTemplate}
                  template={template}
                />
              ))}
            </TemplatePickerGridScroll>
          )}

          {createPending ? (
            <div className="flex shrink-0 justify-center pt-2">
              <PrimaryButtonContent loading>Creating project…</PrimaryButtonContent>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ImagePreviewLightbox
        alt="Template preview"
        className="z-200"
        closeLabel="Close preview"
        onClose={closeLightbox}
        src={lightboxSrc}
      />
    </>
  );
};
