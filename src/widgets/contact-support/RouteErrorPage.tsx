"use client";

import * as Sentry from "@sentry/nextjs";
import { type ReactNode, useEffect } from "react";

import {
  errorPageButtonClassName,
  errorPageDescriptionClassName,
  errorPageMainClassName,
  errorPageTitleClassName,
} from "./error-page-styles";
import { ErrorPageSupportLink } from "./ErrorPageSupportLink";

interface RouteErrorPageProps {
  error: Error & { digest?: string };
  description?: ReactNode;
  /** Optional escape hatch (e.g. a link back to a safe page) when a retry keeps failing.  */
  secondaryAction?: ReactNode;
  title?: string;
  reset: () => void;
}

/**
 * Shared UI for App Router `error.tsx` boundaries. Placed on a route segment, it catches
 * render errors in that segment's subtree so the rest of the app shell stays mounted
 * (instead of unmounting to the root error page), and offers a retry (M5).
 */
export const RouteErrorPage = ({
  error,
  reset,
  title = "Something went wrong",
  description = "An unexpected error occurred. Please try again.",
  secondaryAction,
}: RouteErrorPageProps) => {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <main className={errorPageMainClassName}>
      <div className="mx-auto w-full max-w-[480px]">
        <h1 className={errorPageTitleClassName}>{title}</h1>
        <p className={errorPageDescriptionClassName}>{description}</p>
        <div className="mt-8 flex flex-col items-center gap-4">
          <button className={errorPageButtonClassName} onClick={reset} type="button">
            Try again
          </button>
          {secondaryAction}
          <ErrorPageSupportLink digest={error.digest} errorMessage={error.message} />
        </div>
      </div>
    </main>
  );
};
