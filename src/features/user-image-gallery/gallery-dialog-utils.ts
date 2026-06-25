import { API_ERROR } from "@/shared/lib/i18n/error-codes";

export function isFreePlanUpgradeError(code: string | undefined): boolean {
  return code === API_ERROR.IMAGE_QUOTA_EXCEEDED || code === API_ERROR.IMAGE_TOO_LARGE_FOR_PLAN;
}
