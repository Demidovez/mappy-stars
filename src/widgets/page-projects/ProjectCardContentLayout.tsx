import { type ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

import {
  PROJECT_CARD_BODY_CLASS,
  PROJECT_CARD_METADATA_CLASS,
  PROJECT_CARD_TITLE_WRAPPER_CLASS,
} from "./project-card-layout";

type ProjectCardContentLayoutProps = {
  metadata: ReactNode;
  preview: ReactNode;
  title: ReactNode;
  className?: string;
};

export const ProjectCardContentLayout = ({ className, title, preview, metadata }: ProjectCardContentLayoutProps) => {
  return (
    <div className={cn(PROJECT_CARD_BODY_CLASS, className)}>
      <div className={PROJECT_CARD_TITLE_WRAPPER_CLASS}>{title}</div>
      {preview}
      <div className={PROJECT_CARD_METADATA_CLASS}>{metadata}</div>
    </div>
  );
};
