import { BadRequestError } from "@/server/http/errors";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { isPlusTier, maxImageBytesForTier, maxImageCountForTier } from "./user-images-limits";
import {
  extensionForMime,
  matchesDeclaredMime,
  USER_IMAGE_ALLOWED_MIME_TYPES,
  USER_IMAGE_MAX_BYTES,
} from "./user-images.constants";

import type { UploadFile } from "./user-images-service";
import type { SubscriptionTier } from "@/server/modules/common/enums";

function resolveUploadMime(file: UploadFile): string {
  const declared = file.mimetype.toLowerCase().split(";")[0]?.trim() ?? "";

  if (declared) {
    return declared;
  }

  if (file.originalname.toLowerCase().endsWith(".svg")) {
    return "image/svg+xml";
  }

  return declared;
}

export function assertGalleryUploadAllowed(input: { file: UploadFile; imageCount: number; tier: SubscriptionTier }): {
  ext: string;
  mime: string;
  uploadBody: Buffer;
} {
  const maxCount = maxImageCountForTier(input.tier);
  const maxBytes = maxImageBytesForTier(input.tier);

  if (input.imageCount >= maxCount) {
    throw new BadRequestError(
      isPlusTier(input.tier) ? API_ERROR.IMAGE_PLUS_QUOTA_EXCEEDED : API_ERROR.IMAGE_QUOTA_EXCEEDED,
      {
        params: { maxCount },
      },
    );
  }

  const mime = resolveUploadMime(input.file);

  if (!USER_IMAGE_ALLOWED_MIME_TYPES.has(mime)) {
    throw new BadRequestError(API_ERROR.IMAGE_UNSUPPORTED_TYPE);
  }

  const ext = extensionForMime(mime);

  if (!ext) {
    throw new BadRequestError(API_ERROR.IMAGE_UNSUPPORTED_TYPE);
  }

  if (input.file.size > maxBytes) {
    throw new BadRequestError(API_ERROR.IMAGE_TOO_LARGE_FOR_PLAN, {
      params: { maxMb: maxBytes / (1024 * 1024) },
    });
  }

  if (input.file.size > USER_IMAGE_MAX_BYTES) {
    throw new BadRequestError(API_ERROR.IMAGE_TOO_LARGE, {
      params: { maxMb: USER_IMAGE_MAX_BYTES / (1024 * 1024) },
    });
  }

  const uploadBody = input.file.buffer.length > 0 ? input.file.buffer : null;

  if (!uploadBody) {
    throw new BadRequestError(API_ERROR.IMAGE_EMPTY_UPLOAD);
  }

  if (!matchesDeclaredMime(uploadBody, mime)) {
    throw new BadRequestError(API_ERROR.IMAGE_UNSUPPORTED_TYPE);
  }

  return { mime, ext, uploadBody };
}
