import { toast } from "sonner";

import { ApiRequestError } from "@/shared/api/http-error";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import type { GalleryUploadPlan } from "./gallery-upload-plan";
import type { Locale } from "@/shared/lib/i18n/dictionaries";

type TranslateFn = (key: string, params?: Record<string, number | string>) => string;

export function notifyGalleryUploadPlan(plan: GalleryUploadPlan, input: { locale: Locale; t: TranslateFn }): boolean {
  if (plan.showPlusUpgrade) {
    return true;
  }

  if (plan.showPlusQuotaToast && plan.remainingSlots === 0) {
    toast.error(
      resolveApiErrorMessage(
        new ApiRequestError("", 400, {
          code: API_ERROR.IMAGE_PLUS_QUOTA_EXCEEDED,
          params: { maxCount: plan.maxCount },
        }),
        input,
      ),
    );

    return true;
  }

  if (plan.showOversizedToast) {
    toast.error(input.t("imageGalleryFileTooLarge", { maxMb: plan.maxBytes / (1024 * 1024) }));
  }

  if (plan.showPlusQuotaToast) {
    toast.error(
      resolveApiErrorMessage(
        new ApiRequestError("", 400, {
          code: API_ERROR.IMAGE_PLUS_QUOTA_EXCEEDED,
          params: { maxCount: plan.maxCount },
        }),
        input,
      ),
    );
  }

  return plan.toUpload.length === 0;
}
