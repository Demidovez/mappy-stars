"use client";

import { useCallback, useMemo, useState } from "react";

import { useLocale } from "@/shared/lib/i18n";

import { buildErrorReportContext } from "./build-report-context";
import { ContactSupportDialog } from "./ContactSupportDialog";
import { errorPageLinkClassName } from "./error-page-styles";

type ErrorPageSupportLinkProps = {
  defaultMessage?: string;
  digest?: string;
  errorMessage?: string;
};

export const ErrorPageSupportLink = ({ defaultMessage, digest, errorMessage }: ErrorPageSupportLinkProps) => {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);

  const handleOpen = useCallback(() => {
    setOpen(true);
  }, []);

  const reportContext = useMemo(
    () =>
      buildErrorReportContext({
        digest,
        errorMessage,
        pageUrl: typeof window === "undefined" ? undefined : window.location.href,
      }),
    [digest, errorMessage],
  );

  return (
    <>
      <button className={errorPageLinkClassName} onClick={handleOpen} type="button">
        {t("errorPageContactSupportLink")}
      </button>

      <ContactSupportDialog
        defaultMessage={defaultMessage}
        onOpenChange={setOpen}
        open={open}
        origin="error_page"
        reportContext={reportContext}
        source="error_page"
      />
    </>
  );
};
