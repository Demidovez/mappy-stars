import { ApiRequestError } from "@/shared/api/http-error";

import { userHasPlusPlan } from "./billing-tier";
import { API_ERROR } from "./i18n/error-codes";

export const FREE_MAX_PROJECTS = 1;

export function userHasUnlimitedProjects(tier: string | undefined): boolean {
  return userHasPlusPlan(tier);
}

export function canCreateMoreProjects(tier: string | undefined, projectCount: number): boolean {
  if (userHasUnlimitedProjects(tier)) {
    return true;
  }

  return projectCount < FREE_MAX_PROJECTS;
}

export function isProjectQuotaExceededError(err: unknown): boolean {
  if (!(err instanceof ApiRequestError)) {
    return false;
  }

  return err.code === API_ERROR.PROJECT_QUOTA_EXCEEDED;
}

export function isExportPdfRequiresPlusError(err: unknown): boolean {
  if (!(err instanceof ApiRequestError)) {
    return false;
  }

  return err.code === API_ERROR.EXPORT_PDF_REQUIRES_PLUS;
}
