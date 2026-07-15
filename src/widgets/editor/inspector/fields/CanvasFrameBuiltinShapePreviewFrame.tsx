"use client";

import { cn } from "@/shared/lib/utils";

import { useCanvasFrameBuiltinShapePreview } from "./useCanvasFrameBuiltinShapePreview";

const FRAME_SHAPE_PREVIEW_COLOR = "#000000";

type CanvasFrameBuiltinShapePreviewFrameProps = {
  fileName: string;
  className?: string;
  fallbackLabel?: string;
  layout?: "card" | "inline";
};

export const CanvasFrameBuiltinShapePreviewFrame = ({
  className,
  fallbackLabel,
  fileName,
  layout = "card",
}: CanvasFrameBuiltinShapePreviewFrameProps) => {
  const previewMarkup = useCanvasFrameBuiltinShapePreview({
    color: FRAME_SHAPE_PREVIEW_COLOR,
    fileName,
    opacity: 100,
  });

  return (
    <span
      className={cn(
        "block overflow-hidden bg-muted/20",
        layout === "card" ? "aspect-3/1 w-full" : "aspect-3/1 w-full shrink-0",
        className,
      )}
    >
      {previewMarkup ? (
        <span
          aria-hidden
          className={cn("block size-full dark:[&_svg]:invert", "[&_svg]:block [&_svg]:h-auto [&_svg]:w-full")}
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
