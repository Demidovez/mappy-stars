import { getEnv } from "@/server/config/env";
import { ForbiddenError } from "@/server/http/errors";
import { API_ERROR } from "@/shared/lib/error-codes";

export function getAdminUserId(): null | string {
  const value = getEnv("ADMIN_USER_ID")?.trim();

  return value || null;
}

export function isAdminUserId(userId: string): boolean {
  const adminUserId = getAdminUserId();

  return Boolean(adminUserId && adminUserId === userId);
}

export function assertAdmin(userId: string): void {
  if (!isAdminUserId(userId)) {
    throw new ForbiddenError(API_ERROR.FORBIDDEN);
  }
}
