"use client";

import { useCallback, useId } from "react";

import { cn } from "@/shared/lib/utils";
import { Input, Label, PrimaryButtonContent } from "@/shared/ui";
import {
  APP_DIALOG_CANCEL_BUTTON_CLASS,
  APP_DIALOG_INPUT_CLASS,
  APP_DIALOG_LABEL_CLASS,
  APP_DIALOG_PRIMARY_BUTTON_CLASS,
} from "@/widgets/header/app-dialog-styles";

import { ContactHoneypotField } from "./ContactHoneypotField";
import { useContactSubmit } from "./useContactSubmit";

import type { ContactFormOrigin } from "@/shared/lib/contact-form-origin";

type ContactSupportFormProps = {
  defaultMessage?: string;
  messagePlaceholder?: string;
  origin?: ContactFormOrigin;
  reportContext?: string;
  source?: string;
  onOpenChange: (open: boolean) => void;
};

export const ContactSupportForm = ({
  defaultMessage = "",
  messagePlaceholder = "Your message",
  onOpenChange,
  origin,
  reportContext,
  source = "contact_dialog",
}: ContactSupportFormProps) => {
  const fieldId = useId();

  const handleSuccess = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  const {
    company,
    contact,
    handleCompanyChange,
    handleContactChange,
    handleMessageChange,
    isSubmitting,
    message,
    submit,
  } = useContactSubmit({ defaultMessage, onSuccess: handleSuccess, origin, reportContext, source });

  const handleCancelClick = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  return (
    <form className="flex flex-col gap-6" onSubmit={submit}>
      <ContactHoneypotField onChange={handleCompanyChange} value={company} />

      <div className="grid gap-2">
        <Label className={APP_DIALOG_LABEL_CLASS} htmlFor={`${fieldId}-contact`}>
          Your contact
        </Label>
        <Input
          autoComplete="email"
          className={APP_DIALOG_INPUT_CLASS}
          disabled={isSubmitting}
          id={`${fieldId}-contact`}
          maxLength={100}
          onChange={handleContactChange}
          placeholder="How to reach you (email)"
          required
          type="text"
          value={contact}
        />
      </div>

      <div className="grid gap-2">
        <Label className={APP_DIALOG_LABEL_CLASS} htmlFor={`${fieldId}-message`}>
          Message
        </Label>
        <textarea
          className={cn(APP_DIALOG_INPUT_CLASS, "min-h-[140px] resize-none py-3")}
          disabled={isSubmitting}
          id={`${fieldId}-message`}
          maxLength={3000}
          onChange={handleMessageChange}
          placeholder={messagePlaceholder}
          required
          rows={4}
          value={message}
        />
        <p className="text-sm tracking-[0.5px] text-muted-foreground">Up to 3000 characters</p>
      </div>

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-center">
        <button
          className={`${APP_DIALOG_CANCEL_BUTTON_CLASS} flex-1`}
          disabled={isSubmitting}
          onClick={handleCancelClick}
          type="button"
        >
          Cancel
        </button>
        <button
          aria-busy={isSubmitting || undefined}
          className={`${APP_DIALOG_PRIMARY_BUTTON_CLASS} flex-1 whitespace-nowrap`}
          disabled={isSubmitting}
          type="submit"
        >
          <PrimaryButtonContent loading={isSubmitting}>Send message</PrimaryButtonContent>
        </button>
      </div>
    </form>
  );
};
