"use client";

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import { uploadUserImage } from "@/shared/api";
import { ApiRequestError } from "@/shared/api/http-error";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { API_ERROR } from "@/shared/lib/error-codes";
import { API_ERROR_MESSAGES } from "@/shared/lib/error-messages";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { isFreePlanUpgradeError } from "../gallery-dialog-utils";
import {
  filterGalleryUploadFilesByAllowedTypeExtensions,
  galleryUploadAcceptForAllowedTypeExtensions,
} from "../gallery-type-restrictions";
import { notifyGalleryUploadPlan } from "../gallery-upload-handlers";
import { planGalleryUpload } from "../gallery-upload-plan";

type UseGalleryUploadOptions = {
  currentImageCount: number;
  hasPlusPlan: boolean;
  subscriptionTier: string | undefined;
  allowedTypeExtensions?: readonly string[];
  loadGallery: () => Promise<void>;
  onPlusUpgradeRequired: () => void;
};

export function useGalleryUpload({
  allowedTypeExtensions,
  currentImageCount,
  hasPlusPlan,
  loadGallery,
  onPlusUpgradeRequired,
  subscriptionTier,
}: UseGalleryUploadOptions) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const clearFileInput = useCallback(() => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  const resolveUploadError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiRequestError) {
        const code = err.code;

        if (!hasPlusPlan && isFreePlanUpgradeError(code)) {
          onPlusUpgradeRequired();

          return;
        }
      }

      toast.error(resolveApiErrorMessage(err, API_ERROR_MESSAGES[API_ERROR.IMAGE_UPLOAD_FAILED]));
    },
    [hasPlusPlan, onPlusUpgradeRequired],
  );

  const handleUploadPick = useCallback(
    async (files: FileList | null) => {
      if (!files?.length) {
        return;
      }

      const { accepted, rejectedCount } = await filterGalleryUploadFilesByAllowedTypeExtensions(
        Array.from(files),
        allowedTypeExtensions,
      );

      if (rejectedCount > 0) {
        toast.error(
          allowedTypeExtensions?.length === 1 && allowedTypeExtensions[0] === "svg"
            ? "Only SVG files can be uploaded here."
            : "Some files were skipped because their type is not allowed.",
        );
      }

      if (!accepted.length) {
        clearFileInput();

        return;
      }

      const plan = planGalleryUpload({
        files: accepted,
        currentCount: currentImageCount,
        hasPlusPlan,
        subscriptionTier,
      });

      if (plan.showPlusUpgrade) {
        onPlusUpgradeRequired();
        clearFileInput();

        return;
      }

      const shouldStop = notifyGalleryUploadPlan(plan);

      if (shouldStop) {
        clearFileInput();

        return;
      }

      setUploading(true);

      let uploadedCount = 0;

      try {
        for (const file of plan.toUpload) {
          await uploadUserImage(file);
          uploadedCount += 1;
        }
      } catch (err) {
        resolveUploadError(err);
      } finally {
        // Refresh whenever at least one file landed — a mid-batch failure still uploaded
        // the earlier files server-side, so the list must reflect them (otherwise they
        // look lost until the dialog is reopened). Track the count that actually uploaded.
        if (uploadedCount > 0) {
          trackUmamiEvent("gallery_upload", { count: uploadedCount });
          await loadGallery();
        }

        setUploading(false);
        clearFileInput();
      }
    },
    [
      allowedTypeExtensions,
      clearFileInput,
      currentImageCount,
      hasPlusPlan,
      loadGallery,
      onPlusUpgradeRequired,
      resolveUploadError,
      subscriptionTier,
    ],
  );

  const handleFileInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      void handleUploadPick(event.target.files);
    },
    [handleUploadPick],
  );

  const handleUploadButtonClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  return {
    fileInputRef,
    handleFileInputChange,
    handleUploadButtonClick,
    uploadAccept: galleryUploadAcceptForAllowedTypeExtensions(allowedTypeExtensions),
    uploading,
  };
}
