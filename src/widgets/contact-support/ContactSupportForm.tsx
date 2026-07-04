"use client";

import { useCallback, useId } from "react";

import { PrimaryButtonContent } from "@/shared/ui";
import { inputLandingUnderlineClass, textareaLandingUnderlineClass } from "@/shared/ui/landing-form-classes";
import { APP_DIALOG_CANCEL_BUTTON_CLASS, APP_DIALOG_PRIMARY_BUTTON_CLASS } from "@/widgets/header/app-dialog-styles";

import { ContactHoneypotField } from "./ContactHoneypotField";
import { useContactSubmit } from "./useContactSubmit";

import type { ContactFormOrigin } from "@/shared/lib/contact-form-origin";

type ContactSupportFormProps = {
  defaultMessage?: string;
  origin?: ContactFormOrigin;
  reportContext?: string;
  source?: string;
  onOpenChange: (open: boolean) => void;
};

export const ContactSupportForm = ({
  defaultMessage = "",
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
    <form className="mt-8 flex flex-col gap-6" onSubmit={submit}>
      <ContactHoneypotField onChange={handleCompanyChange} value={company} />

      <div>
        <label className="mb-2 block text-[17px] tracking-[0.5px] text-[#00373e]" htmlFor={`${fieldId}-contact`}>
          Your contact
        </label>
        <input
          autoComplete="email"
          className={inputLandingUnderlineClass}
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

      <div>
        <label className="mb-2 block text-[17px] tracking-[0.5px] text-[#00373e]" htmlFor={`${fieldId}-message`}>
          Message
        </label>
        <textarea
          className={textareaLandingUnderlineClass}
          disabled={isSubmitting}
          id={`${fieldId}-message`}
          maxLength={3000}
          onChange={handleMessageChange}
          placeholder="Your message"
          required
          rows={4}
          value={message}
        />
        <p className="mt-2 text-sm tracking-[0.5px] text-[#00373e]/60">Up to 3000 characters</p>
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
