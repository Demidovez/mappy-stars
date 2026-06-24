import { type ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

export const PROJECT_CARD_ARTICLE_CLASS = "relative rounded-2xl bg-card";

export const PROJECT_CARD_BODY_CLASS = "pointer-events-none relative z-1 flex flex-col gap-5 p-8";

export const PROJECT_CARD_TITLE_WRAPPER_CLASS =
  "min-h-[1.375rem] min-w-0 pr-14 text-base leading-snug font-semibold tracking-tight";

export const PROJECT_CARD_TITLE_CLASS = "min-w-0 truncate font-sans font-semibold tracking-tight";

export const PROJECT_CARD_METADATA_CLASS = "min-h-10 space-y-1";

export const PROJECT_CARD_STAR_MAP_LINE_CLASS = "min-h-5 text-sm leading-snug font-medium";

export const PROJECT_CARD_LAST_SAVED_LINE_CLASS = "text-xs leading-4 text-muted-foreground";

export const PROJECT_CARD_DEFAULT_PREVIEW_ASPECT_RATIO = "3 / 4";

type ProjectCardTitleProps = {
  children: ReactNode;
};

export const ProjectCardTitle = ({ children }: ProjectCardTitleProps) => {
  return <h2 className={PROJECT_CARD_TITLE_CLASS}>{children}</h2>;
};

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
