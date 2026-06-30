import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { BadRequestError } from "./errors";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Appwrite row/file ids: up to 36 chars from [a-zA-Z0-9._-] (includes `ID.unique()` output). */
export const APPWRITE_ID_RE = /^[a-zA-Z0-9._-]{1,36}$/;

export function isValidAppwriteId(value: string): boolean {
  return APPWRITE_ID_RE.test(value.trim());
}

/** Replaces NestJS ParseUUIDPipe (same 400 message). */
export function parseUuidParam(value: string): string {
  if (!UUID_RE.test(value)) {
    throw new BadRequestError(API_ERROR.VALIDATION_UUID);
  }

  return value;
}

/** Validates Appwrite TablesDB row ids and Storage file ids used in URL params. */
export function parseAppwriteIdParam(value: string): string {
  const trimmed = value.trim();

  if (!APPWRITE_ID_RE.test(trimmed)) {
    throw new BadRequestError(API_ERROR.VALIDATION_UUID);
  }

  return trimmed;
}
