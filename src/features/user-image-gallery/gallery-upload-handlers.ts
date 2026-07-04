import { toast } from "sonner";

import { ApiRequestError } from "@/shared/api/http-error";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { API_ERROR } from "@/shared/lib/error-codes";
import { formatTemplate } from "@/shared/lib/format-template";

import type { GalleryUploadPlan } from "./gallery-upload-plan";

export function notifyGalleryUploadPlan(plan: GalleryUploadPlan): boolean {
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
      ),
    );

    return true;
  }

  if (plan.showOversizedToast) {
    toast.error(
      formatTemplate("Each file must be at most {{maxMb}} MB. Larger files were skipped.", {
        maxMb: plan.maxBytes / (1024 * 1024),
      }),
    );
  }

  if (plan.showPlusQuotaToast) {
    toast.error(
      resolveApiErrorMessage(
        new ApiRequestError("", 400, {
          code: API_ERROR.IMAGE_PLUS_QUOTA_EXCEEDED,
          params: { maxCount: plan.maxCount },
        }),
      ),
    );
  }

  return plan.toUpload.length === 0;
}
