"use client";

import { cn } from "@/shared/lib/utils";

import { useDividerBuiltinShapePreview } from "./useDividerBuiltinShapePreview";

const DIVIDER_SHAPE_PREVIEW_COLOR = "#000000";

type DividerBuiltinShapePreviewFrameProps = {
  aspectRatio: number;
  fileName: string;
  className?: string;
  fallbackLabel?: string;
  layout?: "card" | "inline";
};

export const DividerBuiltinShapePreviewFrame = ({
  aspectRatio,
  className,
  fallbackLabel,
  fileName,
  layout = "card",
}: DividerBuiltinShapePreviewFrameProps) => {
  const previewMarkup = useDividerBuiltinShapePreview({
    color: DIVIDER_SHAPE_PREVIEW_COLOR,
    fileName,
    opacity: 1,
  });

  return (
    <span
      className={cn(
        "block overflow-hidden rounded-lg bg-muted/20",
        layout === "card" ? "w-full" : "min-w-0 shrink-0",
        className,
      )}
      style={layout === "card" ? { aspectRatio } : undefined}
    >
      {previewMarkup ? (
        <span
          aria-hidden
          className="block size-full [&_svg]:block [&_svg]:size-full dark:[&_svg]:invert"
          dangerouslySetInnerHTML={{ __html: previewMarkup }}
        />
      ) : (
        <span className="flex size-full items-center justify-center px-2 text-xs text-muted-foreground">
          {fallbackLabel}
        </span>
      )}
    </span>
  );
};
