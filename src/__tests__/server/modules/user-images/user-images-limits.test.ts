import { describe, expect, it } from "vitest";

import { SubscriptionTier } from "@/server/modules/common/enums";
import {
  maxImageBytesForTier,
  maxImageCountForTier,
  USER_IMAGE_FREE_MAX_BYTES,
  USER_IMAGE_FREE_MAX_COUNT,
  USER_IMAGE_HIGH_COUNT_ALERT_THRESHOLD,
  USER_IMAGE_LARGE_UPLOAD_ALERT_BYTES,
  USER_IMAGE_PLUS_MAX_BYTES,
  USER_IMAGE_PLUS_MAX_COUNT,
} from "@/server/modules/user-images/user-images-limits";

describe("user-images-limits", () => {
  it("defines Free limits", () => {
    expect(USER_IMAGE_FREE_MAX_COUNT).toBe(10);
    expect(USER_IMAGE_FREE_MAX_BYTES).toBe(10 * 1024 * 1024);
  });

  it("defines Plus limits", () => {
    expect(USER_IMAGE_PLUS_MAX_COUNT).toBe(1000);
    expect(USER_IMAGE_PLUS_MAX_BYTES).toBe(300 * 1024 * 1024);
  });

  it("defines alert thresholds", () => {
    expect(USER_IMAGE_LARGE_UPLOAD_ALERT_BYTES).toBe(200 * 1024 * 1024);
    expect(USER_IMAGE_HIGH_COUNT_ALERT_THRESHOLD).toBe(300);
  });

  it("returns tier-specific max count", () => {
    expect(maxImageCountForTier(SubscriptionTier.Free)).toBe(10);
    expect(maxImageCountForTier(SubscriptionTier.Plus)).toBe(1000);
    expect(maxImageCountForTier(SubscriptionTier.Pro)).toBe(1000);
  });

  it("returns tier-specific max bytes", () => {
    expect(maxImageBytesForTier(SubscriptionTier.Free)).toBe(USER_IMAGE_FREE_MAX_BYTES);
    expect(maxImageBytesForTier(SubscriptionTier.Plus)).toBe(USER_IMAGE_PLUS_MAX_BYTES);
    expect(maxImageBytesForTier(SubscriptionTier.Pro)).toBe(USER_IMAGE_PLUS_MAX_BYTES);
  });
});
