"use client";

import { RouteErrorPage } from "@/widgets/contact-support";

interface ErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

const ProjectEditorError = ({ error, reset }: ErrorProps) => {
  return (
    <RouteErrorPage
      description={
        <>
          Something went wrong while opening this project.
          <br />
          You can retry, or go back to your projects.
        </>
      }
      error={error}
      reset={reset}
    />
  );
};

export default ProjectEditorError;
