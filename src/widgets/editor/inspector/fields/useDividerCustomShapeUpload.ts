import { useCallback, useRef, useState } from "react";

import { uploadUserImage } from "@/shared/api/client";
import { type DividerCustomShapeSource } from "@/shared/lib/divider-shapes/custom-shape";
import { dividerShapeSvgAspectRatio } from "@/shared/lib/divider-shapes/tint-shape-svg";
import { useLocale } from "@/shared/lib/i18n";
import { looksLikeSvgFromBlob } from "@/shared/lib/looks-like-svg";

import type { ApiUser } from "@/shared/api/types";

type UseDividerCustomShapeUploadParams = {
  user: ApiUser | null;
  onCustomShapeChange: (customShape: DividerCustomShapeSource) => void;
  onBlur?: () => void;
};

export function useDividerCustomShapeUpload({ onBlur, onCustomShapeChange, user }: UseDividerCustomShapeUploadParams) {
  const { t } = useLocale();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<null | string>(null);

  const handleOpenUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleUploadChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];

      event.target.value = "";

      if (!file) {
        return;
      }

      setUploadError(null);

      const isSvg =
        file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")
          ? await looksLikeSvgFromBlob(file)
          : false;

      if (!isSvg) {
        setUploadError(t("dividerCustomShapeUploadError"));

        return;
      }

      if (!user) {
        setUploadError(t("dividerCustomShapeUploadAuthRequired"));

        return;
      }

      setIsUploading(true);

      try {
        const svgText = await file.text();
        const aspectRatio = dividerShapeSvgAspectRatio(svgText);
        const uploaded = await uploadUserImage(file);

        onCustomShapeChange({ aspectRatio, kind: "user", userImageId: uploaded.id });
        onBlur?.();
      } catch {
        setUploadError(t("dividerCustomShapeUploadError"));
      } finally {
        setIsUploading(false);
      }
    },
    [onBlur, onCustomShapeChange, t, user],
  );

  return {
    fileInputRef,
    handleOpenUpload,
    handleUploadChange,
    isUploading,
    uploadError,
  };
}
