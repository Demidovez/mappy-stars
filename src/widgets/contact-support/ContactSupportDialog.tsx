"use client";

import { cn } from "@/shared/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui";
import {
  APP_DIALOG_DESCRIPTION_CLASS,
  APP_DIALOG_SHELL_CLASS,
  APP_DIALOG_TITLE_CLASS,
} from "@/widgets/header/app-dialog-styles";

import { ContactSupportForm } from "./ContactSupportForm";

import type { ContactFormOrigin } from "@/shared/lib/contact-form-origin";

type ContactSupportDialogProps = {
  open: boolean;
  defaultMessage?: string;
  description?: string;
  messagePlaceholder?: string;
  origin?: ContactFormOrigin;
  reportContext?: string;
  showDescription?: boolean;
  source?: string;
  title?: string;
  onOpenChange: (open: boolean) => void;
};

export const ContactSupportDialog = ({
  defaultMessage = "",
  description = "Tell us what happened and how we can reach you.",
  messagePlaceholder,
  onOpenChange,
  open,
  origin,
  reportContext,
  showDescription = true,
  source,
  title = "Send us a message",
}: ContactSupportDialogProps) => {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent
        className={cn(APP_DIALOG_SHELL_CLASS, "max-h-[90dvh] overflow-y-auto")}
        data-app-dialog
        showCloseButton={false}
      >
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className={APP_DIALOG_TITLE_CLASS}>{title}</DialogTitle>
          {showDescription ? (
            <DialogDescription className={APP_DIALOG_DESCRIPTION_CLASS}>{description}</DialogDescription>
          ) : null}
        </DialogHeader>

        {open ? (
          <ContactSupportForm
            defaultMessage={defaultMessage}
            key={defaultMessage}
            messagePlaceholder={messagePlaceholder}
            onOpenChange={onOpenChange}
            origin={origin}
            reportContext={reportContext}
            source={source}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
};
