import { DEFAULT_NEW_PROJECT_POSTER_PX } from "@/shared/lib/poster-print";

export const PROJECT_CARD_PREVIEW_LAYOUT_CLASS = "relative mx-auto block w-[63.75%] shrink-0 border-[3px]";

export const PROJECT_CARD_PREVIEW_FRAME_CLASS = `${PROJECT_CARD_PREVIEW_LAYOUT_CLASS} border-black bg-muted/30`;

export const PROJECT_CARD_PREVIEW_SKELETON_FRAME_CLASS = `${PROJECT_CARD_PREVIEW_LAYOUT_CLASS} border-transparent`;

export function getProjectCardPreviewAspectRatio(width: number, height: number): string {
  if (width <= 0 || height <= 0) {
    return `${DEFAULT_NEW_PROJECT_POSTER_PX.posterWidth} / ${DEFAULT_NEW_PROJECT_POSTER_PX.posterHeight}`;
  }

  return `${width} / ${height}`;
}

export const PROJECT_CARD_DEFAULT_PREVIEW_ASPECT_RATIO = getProjectCardPreviewAspectRatio(
  DEFAULT_NEW_PROJECT_POSTER_PX.posterWidth,
  DEFAULT_NEW_PROJECT_POSTER_PX.posterHeight,
);
