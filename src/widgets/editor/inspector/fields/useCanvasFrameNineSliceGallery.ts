import { useCallback, useState } from "react";

import { fetchUserImageBlob } from "@/shared/api";
import { defaultUserFrameSliceInsets, type FrameSliceInsets } from "@/shared/lib/frame-nine-slice/slice-insets";
import { defaultFrameNineSliceSource, type FrameNineSliceSource } from "@/shared/lib/frame-nine-slice/source";
import { looksLikeSvgFromBlob } from "@/shared/lib/looks-like-svg";
import { parseShapeSvgSourceSize } from "@/shared/lib/shape-assets/tint-shape-svg";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { useUserImageGalleryDialog } from "../user-image/useUserImageGalleryDialog";

import type { ApiUser } from "@/shared/api/types";

type UseCanvasFrameNineSliceGalleryParams = {
  user: ApiUser | null;
  onNineSliceChange: (nineSlice: FrameNineSliceSource) => void;
  onBlur?: () => void;
};

export function useCanvasFrameNineSliceGallery({
  onBlur,
  onNineSliceChange,
  user,
}: UseCanvasFrameNineSliceGalleryParams) {
  const { galleryOpen, handleOpenGallery, setGalleryOpen } = useUserImageGalleryDialog({
    onBeforeOpen: () => trackUmamiEvent("canvas_frame_shape_gallery_open"),
    user,
  });

  const [isSelecting, setIsSelecting] = useState(false);
  const [selectError, setSelectError] = useState<null | string>(null);

  const handleSelectImage = useCallback(
    async (imageId: string) => {
      setGalleryOpen(false);
      setSelectError(null);
      setIsSelecting(true);

      try {
        const blob = await fetchUserImageBlob(imageId);
        const isSvg = await looksLikeSvgFromBlob(blob);

        if (!isSvg) {
          setSelectError("Only SVG files are supported.");

          return;
        }

        const svgText = await blob.text();
        const sourceSize = parseShapeSvgSourceSize(svgText);
        const sourceSide = Math.max(sourceSize.width, sourceSize.height);
        const slice: FrameSliceInsets = defaultUserFrameSliceInsets(sourceSide);

        onNineSliceChange({ kind: "user", userImageId: imageId, slice });
        onBlur?.();
      } catch {
        setSelectError("Could not use the selected image.");
      } finally {
        setIsSelecting(false);
      }
    },
    [onBlur, onNineSliceChange, setGalleryOpen],
  );

  const handleRemoveUserShape = useCallback(() => {
    onNineSliceChange(defaultFrameNineSliceSource());
    onBlur?.();
  }, [onBlur, onNineSliceChange]);

  return {
    galleryOpen,
    handleOpenGallery,
    handleRemoveUserShape,
    handleSelectImage,
    isSelecting,
    selectError,
    setGalleryOpen,
  };
}
