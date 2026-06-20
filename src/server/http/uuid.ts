import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { BadRequestError } from "./errors";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Replaces NestJS ParseUUIDPipe (same 400 message). */
export function parseUuidParam(value: string): string {
  if (!UUID_RE.test(value)) {
    throw new BadRequestError(API_ERROR.VALIDATION_UUID);
  }

  return value;
}
