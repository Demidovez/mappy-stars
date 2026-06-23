import { BadRequestError } from "@/server/http/errors";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

export function assertSessionSecret(secret: null | string | undefined): asserts secret is string {
  if (!secret?.trim()) {
    throw new BadRequestError(API_ERROR.BAD_REQUEST, {
      detail:
        "Appwrite createSession returned an empty session secret. Create sessions with the server Account client (API key).",
    });
  }
}
