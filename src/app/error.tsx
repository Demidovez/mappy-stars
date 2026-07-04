"use client";

import { RouteErrorPage } from "@/widgets/contact-support";

interface ErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

const ErrorPage = ({ error, reset }: ErrorProps) => {
  return <RouteErrorPage error={error} reset={reset} />;
};

export default ErrorPage;
