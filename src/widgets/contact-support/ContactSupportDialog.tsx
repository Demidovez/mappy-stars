"use client";

import { useLocale } from "@/shared/lib/i18n";
import { Dialog, DialogContent } from "@/shared/ui";

import { ContactSupportForm } from "./ContactSupportForm";

import type { ContactFormOrigin } from "@/shared/lib/contact-form-origin";

type ContactSupportDialogProps = {
  open: boolean;
  defaultMessage?: string;
  origin?: ContactFormOrigin;
  reportContext?: string;
  showDescription?: boolean;
  source?: string;
  onOpenChange: (open: boolean) => void;
};

export const ContactSupportDialog = ({
  defaultMessage = "",
  onOpenChange,
  open,
  origin,
  reportContext,
  showDescription = true,
  source,
}: ContactSupportDialogProps) => {
  const { t } = useLocale();

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent
        className="max-h-[90dvh] max-w-[480px] overflow-y-auto rounded-[36px] bg-white px-5 py-10 text-[#00373e] shadow-[0_24px_60px_-28px_rgba(0,55,62,0.18)] sm:rounded-[50px] sm:px-8 sm:py-12"
        showCloseButton={false}
      >
        <div className="flex flex-col gap-2 text-left">
          <h2 className="text-balance text-2xl font-semibold leading-tight tracking-[0.5px] sm:text-[30px]">
            {t("homeFormHeading")}
          </h2>
          {showDescription ? (
            <p className="text-[17px] leading-snug tracking-[0.3px] text-[#00373e]/85">
              {t("errorPageContactSupportHint")}
            </p>
          ) : null}
        </div>

        {open ? (
          <ContactSupportForm
            defaultMessage={defaultMessage}
            key={defaultMessage}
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
