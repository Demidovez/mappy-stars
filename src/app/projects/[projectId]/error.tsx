"use client";

import Link from "next/link";

import { errorPageLinkClassName, RouteErrorPage } from "@/widgets/contact-support";

interface ErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

const ProjectEditorError = ({ error, reset }: ErrorProps) => {
  return (
    <RouteErrorPage
      description="Something went wrong while opening this project. You can retry, or go back to your projects."
      error={error}
      reset={reset}
      secondaryAction={
        <Link className={errorPageLinkClassName} href="/projects">
          Back to projects
        </Link>
      }
    />
  );
};

export default ProjectEditorError;
