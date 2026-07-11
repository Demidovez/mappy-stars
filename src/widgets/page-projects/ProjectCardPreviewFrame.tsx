import { type ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

import {
  PROJECT_CARD_PREVIEW_FRAME_CLASS,
  PROJECT_CARD_PREVIEW_SKELETON_FRAME_CLASS,
} from "./project-card-preview-frame";

type ProjectCardPreviewFrameProps = {
  aspectRatio: string;
  children: ReactNode;
  className?: string;
  variant?: "content" | "skeleton";
};

export const ProjectCardPreviewFrame = ({
  aspectRatio,
  children,
  className,
  variant = "content",
}: ProjectCardPreviewFrameProps) => {
  return (
    <div
      className={cn(
        variant === "skeleton" ? PROJECT_CARD_PREVIEW_SKELETON_FRAME_CLASS : PROJECT_CARD_PREVIEW_FRAME_CLASS,
        className,
      )}
      style={{ aspectRatio }}
    >
      {children}
    </div>
  );
};
