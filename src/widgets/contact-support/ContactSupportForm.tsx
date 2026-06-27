"use client";

import { useCallback, useId, useState } from "react";
import { toast } from "sonner";

import { submitContactMessage } from "@/shared/api";
import { resolveApiErrorDescription } from "@/shared/lib/api-errors";
import { useLocale } from "@/shared/lib/i18n";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { PrimaryButtonContent } from "@/shared/ui";
import { inputLandingUnderlineClass, textareaLandingUnderlineClass } from "@/shared/ui/landing-form-classes";
import { APP_DIALOG_CANCEL_BUTTON_CLASS, APP_DIALOG_PRIMARY_BUTTON_CLASS } from "@/widgets/header/app-dialog-styles";

import { appendReportContext } from "./build-report-context";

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
  const { locale, t } = useLocale();
  const [formContact, setFormContact] = useState("");
  const [formMessage, setFormMessage] = useState(defaultMessage);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFormContactChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setFormContact(event.target.value);
  }, []);

  const handleFormMessageChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setFormMessage(event.target.value);
  }, []);

  const handleCancelClick = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  const handleSubmit = useCallback(
    async (event: React.SyntheticEvent<HTMLFormElement>) => {
      event.preventDefault();

      const contact = formContact.trim();
      const message = formMessage.trim();

      if (!contact || !message) {
        return;
      }

      setIsSubmitting(true);
      trackUmamiEvent("contact_submit", { source });

      try {
        await submitContactMessage({
          contact,
          locale,
          message: appendReportContext(message, reportContext),
          origin,
        });
        trackUmamiEvent("contact_success", { source });
        toast.success(t("homeContactSubmitSuccess"));
        setFormContact("");
        setFormMessage("");
        onOpenChange(false);
      } catch (error) {
        trackUmamiEvent("contact_failed", { source });
        reportUnexpectedError(error, { feature: "contact", source, surface: "client" });
        toast.error(t("homeContactSubmitError"), {
          description: resolveApiErrorDescription(error, { locale, t }, "homeContactSubmitError"),
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    [formContact, formMessage, locale, onOpenChange, origin, reportContext, source, t],
  );

  return (
    <form className="mt-8 flex flex-col gap-6" onSubmit={handleSubmit}>
      <div>
        <label className="mb-2 block text-[17px] tracking-[0.5px] text-[#00373e]" htmlFor={`${fieldId}-contact`}>
          {t("homeFormContactLabel")}
        </label>
        <input
          autoComplete="email"
          className={inputLandingUnderlineClass}
          disabled={isSubmitting}
          id={`${fieldId}-contact`}
          maxLength={100}
          onChange={handleFormContactChange}
          placeholder={t("homePlaceholderContact")}
          required
          type="text"
          value={formContact}
        />
      </div>

      <div>
        <label className="mb-2 block text-[17px] tracking-[0.5px] text-[#00373e]" htmlFor={`${fieldId}-message`}>
          {t("homeFormMessageLabel")}
        </label>
        <textarea
          className={textareaLandingUnderlineClass}
          disabled={isSubmitting}
          id={`${fieldId}-message`}
          maxLength={3000}
          onChange={handleFormMessageChange}
          placeholder={t("homePlaceholderMessage")}
          required
          rows={4}
          value={formMessage}
        />
        <p className="mt-2 text-sm tracking-[0.5px] text-[#00373e]/60">{t("homeFormMessageHint")}</p>
      </div>

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-center">
        <button
          className={`${APP_DIALOG_CANCEL_BUTTON_CLASS} flex-1`}
          disabled={isSubmitting}
          onClick={handleCancelClick}
          type="button"
        >
          {t("cancel")}
        </button>
        <button
          aria-busy={isSubmitting || undefined}
          className={`${APP_DIALOG_PRIMARY_BUTTON_CLASS} flex-1 whitespace-nowrap`}
          disabled={isSubmitting}
          type="submit"
        >
          <PrimaryButtonContent loading={isSubmitting}>{t("homeBtnSend")}</PrimaryButtonContent>
        </button>
      </div>
    </form>
  );
};
