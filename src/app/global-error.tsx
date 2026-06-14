"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { Button } from "@/shared/ui";

interface GlobalErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

const GlobalError = ({ error, reset }: GlobalErrorProps) => {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-5 text-center">
          <h1 className="text-4xl font-semibold text-foreground md:text-5xl">Something went wrong</h1>
          <p className="max-w-md text-base text-foreground/70">An unexpected error occurred. Please try again.</p>
          <Button onClick={reset} type="button">
            Try again
          </Button>
        </main>
      </body>
    </html>
  );
};

export default GlobalError;
