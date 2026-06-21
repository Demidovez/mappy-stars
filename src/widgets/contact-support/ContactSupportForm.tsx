"use client";

import { useCallback, useId, useState } from "react";
import { toast } from "sonner";

import { submitContactMessage } from "@/shared/api";
import { resolveApiErrorDescription } from "@/shared/lib/api-errors";
import { useLocale } from "@/shared/lib/i18n";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { Input, PrimaryButtonContent, Textarea } from "@/shared/ui";
import { inputLandingClass, primarySubmitClass } from "@/widgets/auth-modal/constants";

import { appendReportContext } from "./build-report-context";

type ContactSupportFormProps = {
  defaultMessage: string;
  reportContext?: string;
  onOpenChange: (open: boolean) => void;
};

export const ContactSupportForm = ({ defaultMessage, onOpenChange, reportContext }: ContactSupportFormProps) => {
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

  const handleSubmit = useCallback(
    async (event: React.SyntheticEvent<HTMLFormElement>) => {
      event.preventDefault();

      const contact = formContact.trim();
      const message = formMessage.trim();

      if (!contact || !message) {
        return;
      }

      setIsSubmitting(true);
      trackUmamiEvent("contact_submit", { source: "error_page" });

      try {
        await submitContactMessage({
          contact,
          locale,
          message: appendReportContext(message, reportContext),
        });
        trackUmamiEvent("contact_success", { source: "error_page" });
        toast.success(t("homeContactSubmitSuccess"));
        setFormContact("");
        setFormMessage("");
        onOpenChange(false);
      } catch (error) {
        trackUmamiEvent("contact_failed", { source: "error_page" });
        reportUnexpectedError(error, { feature: "contact", surface: "client", source: "error_page" });
        toast.error(t("homeContactSubmitError"), {
          description: resolveApiErrorDescription(error, { locale, t }, "homeContactSubmitError"),
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    [formContact, formMessage, locale, onOpenChange, reportContext, t],
  );

  return (
    <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-2 text-left">
        <label className="text-[15px] font-medium tracking-[0.2px]" htmlFor={`${fieldId}-contact`}>
          {t("homeFormContactLabel")}
        </label>
        <Input
          autoComplete="email"
          className={inputLandingClass}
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

      <div className="flex flex-col gap-2 text-left">
        <label className="text-[15px] font-medium tracking-[0.2px]" htmlFor={`${fieldId}-message`}>
          {t("homeFormMessageLabel")}
        </label>
        <Textarea
          className={`${inputLandingClass} min-h-[120px] resize-none py-3`}
          disabled={isSubmitting}
          id={`${fieldId}-message`}
          maxLength={3000}
          onChange={handleFormMessageChange}
          placeholder={t("homePlaceholderMessage")}
          required
          rows={4}
          value={formMessage}
        />
        <p className="text-sm tracking-[0.2px] text-[#00373e]/60">{t("homeFormMessageHint")}</p>
      </div>

      <button
        aria-busy={isSubmitting || undefined}
        className={primarySubmitClass}
        disabled={isSubmitting}
        type="submit"
      >
        <PrimaryButtonContent loading={isSubmitting}>{t("homeBtnSend")}</PrimaryButtonContent>
      </button>
    </form>
  );
};
