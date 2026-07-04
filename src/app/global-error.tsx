"use client";

import * as Sentry from "@sentry/nextjs";
import { useCallback, useEffect, useMemo, useState } from "react";

import "@/app/globals.css";

import { ThemeProvider, Toaster } from "@/shared/ui";
import {
  buildErrorReportContext,
  ContactSupportDialog,
  errorPageButtonClassName,
  errorPageDescriptionClassName,
  errorPageLinkClassName,
  errorPageMainClassName,
  errorPageTitleClassName,
} from "@/widgets/contact-support";

interface GlobalErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

const GlobalError = ({ error, reset }: GlobalErrorProps) => {
  const [supportOpen, setSupportOpen] = useState(false);

  const openSupport = useCallback(() => {
    setSupportOpen(true);
  }, []);

  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  const reportContext = useMemo(
    () =>
      buildErrorReportContext({
        digest: error.digest,
        errorMessage: error.message,
        pageUrl: typeof window === "undefined" ? undefined : window.location.href,
      }),
    [error.digest, error.message],
  );

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-background text-foreground">
        <ThemeProvider attribute="class" defaultTheme="light" disableTransitionOnChange enableSystem>
          <main className={errorPageMainClassName}>
            <div className="mx-auto w-full max-w-[480px]">
              <h1 className={errorPageTitleClassName} suppressHydrationWarning>
                Something went wrong
              </h1>
              <p className={errorPageDescriptionClassName} suppressHydrationWarning>
                An unexpected error occurred. Please try again.
              </p>
              <div className="mt-8 flex flex-col items-center gap-4">
                <button className={errorPageButtonClassName} onClick={reset} suppressHydrationWarning type="button">
                  Try again
                </button>
                <button className={errorPageLinkClassName} onClick={openSupport} suppressHydrationWarning type="button">
                  Report a problem
                </button>
              </div>
            </div>
          </main>

          <ContactSupportDialog onOpenChange={setSupportOpen} open={supportOpen} reportContext={reportContext} />
          <Toaster position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
};

export default GlobalError;
