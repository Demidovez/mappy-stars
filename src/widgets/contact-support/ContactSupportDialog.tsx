"use client";

import { useLocale } from "@/shared/lib/i18n";
import { Dialog, DialogContent } from "@/shared/ui";

import { ContactSupportForm } from "./ContactSupportForm";

type ContactSupportDialogProps = {
  open: boolean;
  defaultMessage?: string;
  reportContext?: string;
  onOpenChange: (open: boolean) => void;
};

export const ContactSupportDialog = ({
  defaultMessage = "",
  onOpenChange,
  open,
  reportContext,
}: ContactSupportDialogProps) => {
  const { t } = useLocale();

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent
        className="max-h-[90dvh] max-w-[480px] overflow-y-auto rounded-[36px] border-[#00373e]/10 bg-white px-5 py-10 text-[#00373e] shadow-[0_24px_60px_-28px_rgba(0,55,62,0.18)] sm:rounded-[50px] sm:px-8 sm:py-12"
        showCloseButton
      >
        <div className="flex flex-col gap-2 text-center sm:text-left">
          <h2 className="text-balance text-2xl font-bold leading-tight tracking-[0.5px] sm:text-3xl">
            {t("homeFormHeading")}
          </h2>
          <p className="text-[17px] leading-snug tracking-[0.3px] text-[#00373e]/85">
            {t("errorPageContactSupportHint")}
          </p>
        </div>

        {open ? (
          <ContactSupportForm
            defaultMessage={defaultMessage}
            key={defaultMessage}
            onOpenChange={onOpenChange}
            reportContext={reportContext}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
};
