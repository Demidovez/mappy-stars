import { useCallback, useState } from "react";

import { fetchUserImageBlob } from "@/shared/api";
import {
  defaultDividerCustomShapeSource,
  type DividerCustomShapeSource,
} from "@/shared/lib/divider-shapes/custom-shape";
import { dividerShapeSvgAspectRatio } from "@/shared/lib/divider-shapes/tint-shape-svg";
import { useLocale } from "@/shared/lib/i18n";
import { looksLikeSvgFromBlob } from "@/shared/lib/looks-like-svg";
import { trackUmamiEvent } from "@/shared/lib/umami";

import type { ApiUser } from "@/shared/api/types";

type UseDividerCustomShapeGalleryParams = {
  user: ApiUser | null;
  onCustomShapeChange: (customShape: DividerCustomShapeSource) => void;
  onBlur?: () => void;
};

export function useDividerCustomShapeGallery({
  onBlur,
  onCustomShapeChange,
  user,
}: UseDividerCustomShapeGalleryParams) {
  const { t } = useLocale();
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectError, setSelectError] = useState<null | string>(null);

  const handleOpenGallery = useCallback(() => {
    if (!user) {
      setSelectError(t("dividerCustomShapeGalleryAuthRequired"));

      return;
    }

    setSelectError(null);
    trackUmamiEvent("divider_shape_gallery_open");
    setGalleryOpen(true);
  }, [t, user]);

  const handleSelectImage = useCallback(
    async (imageId: string) => {
      setGalleryOpen(false);
      setSelectError(null);
      setIsSelecting(true);

      try {
        const blob = await fetchUserImageBlob(imageId);
        const isSvg = await looksLikeSvgFromBlob(blob);

        if (!isSvg) {
          setSelectError(t("dividerCustomShapeGallerySvgOnlyError"));

          return;
        }

        const svgText = await blob.text();
        const aspectRatio = dividerShapeSvgAspectRatio(svgText);

        onCustomShapeChange({ aspectRatio, kind: "user", userImageId: imageId });
        onBlur?.();
      } catch {
        setSelectError(t("dividerCustomShapeGallerySelectError"));
      } finally {
        setIsSelecting(false);
      }
    },
    [onBlur, onCustomShapeChange, t],
  );

  const handleRemoveUserShape = useCallback(() => {
    onCustomShapeChange(defaultDividerCustomShapeSource());
    onBlur?.();
  }, [onBlur, onCustomShapeChange]);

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
