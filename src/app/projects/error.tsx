"use client";

import { RouteErrorPage } from "@/widgets/contact-support";

interface ErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

const ProjectsError = ({ error, reset }: ErrorProps) => {
  return <RouteErrorPage description="We couldn't load your projects. Please try again." error={error} reset={reset} />;
};

export default ProjectsError;
