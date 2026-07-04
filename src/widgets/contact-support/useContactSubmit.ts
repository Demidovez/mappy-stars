"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";

import { submitContactMessage } from "@/shared/api";
import { resolveApiErrorDescription } from "@/shared/lib/api-errors";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { appendReportContext } from "./build-report-context";

import type { ContactFormOrigin } from "@/shared/lib/contact-form-origin";

const SUCCESS_MESSAGE = "Message sent. We’ll get back to you soon.";
const ERROR_MESSAGE = "Could not send the message. Please try again or write to us by email.";

type UseContactSubmitOptions = {
  defaultMessage?: string;
  origin?: ContactFormOrigin;
  reportContext?: string;
  source?: string;
  onSuccess?: () => void;
};

/**
 * Shared submit logic for the two contact forms (landing section + support dialog):
 * trim/guard, analytics, honeypot field, and toast/error handling. Extracted so the two
 * copies can't drift; presentation stays in each form.
 */
export function useContactSubmit({
  defaultMessage = "",
  onSuccess,
  origin,
  reportContext,
  source,
}: UseContactSubmitOptions) {
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState(defaultMessage);
  const [company, setCompany] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleContactChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setContact(event.target.value);
  }, []);

  const handleMessageChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(event.target.value);
  }, []);

  const handleCompanyChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setCompany(event.target.value);
  }, []);

  const submit = useCallback(
    async (event?: React.FormEvent<HTMLFormElement>) => {
      event?.preventDefault();

      const trimmedContact = contact.trim();
      const trimmedMessage = message.trim();

      if (!trimmedContact || !trimmedMessage) {
        return;
      }

      const tracking = source ? { source } : undefined;

      setIsSubmitting(true);
      trackUmamiEvent("contact_submit", tracking);

      try {
        await submitContactMessage({
          company,
          contact: trimmedContact,
          message: appendReportContext(trimmedMessage, reportContext),
          origin,
        });
        trackUmamiEvent("contact_success", tracking);
        toast.success(SUCCESS_MESSAGE);
        setContact("");
        setMessage("");
        onSuccess?.();
      } catch (error) {
        trackUmamiEvent("contact_failed", tracking);
        reportUnexpectedError(
          error,
          source ? { feature: "contact", source, surface: "client" } : { feature: "contact", surface: "client" },
        );
        toast.error(ERROR_MESSAGE, { description: resolveApiErrorDescription(error, ERROR_MESSAGE) });
      } finally {
        setIsSubmitting(false);
      }
    },
    [company, contact, message, onSuccess, origin, reportContext, source],
  );

  return {
    company,
    contact,
    handleCompanyChange,
    handleContactChange,
    handleMessageChange,
    isSubmitting,
    message,
    submit,
  };
}
