import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  sendGalleryHighCountAlert,
  sendGalleryLargeUploadAlert,
} from "@/server/modules/notifications/notifications-service";
import * as telegram from "@/server/modules/notifications/telegram";

describe("gallery notifications", () => {
  beforeEach(() => {
    vi.spyOn(telegram, "sendTelegramMessage").mockResolvedValue({ ok: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sendGalleryLargeUploadAlert posts to Telegram", async () => {
    await sendGalleryLargeUploadAlert({
      userId: "user-1",
      email: "user@example.com",
      displayName: "Demo",
      subscriptionTier: "PLUS",
      fileName: "big.png",
      sizeBytes: 250 * 1024 * 1024,
    });

    expect(telegram.sendTelegramMessage).toHaveBeenCalledTimes(1);

    const text = vi.mocked(telegram.sendTelegramMessage).mock.calls[0]?.[0] ?? "";

    expect(text).toContain("Large gallery upload");
    expect(text).toContain("user@example.com");
  });

  it("sendGalleryHighCountAlert posts to Telegram", async () => {
    await sendGalleryHighCountAlert({
      userId: "user-1",
      email: "user@example.com",
      subscriptionTier: "PLUS",
      count: 301,
    });

    expect(telegram.sendTelegramMessage).toHaveBeenCalledTimes(1);

    const text = vi.mocked(telegram.sendTelegramMessage).mock.calls[0]?.[0] ?? "";

    expect(text).toContain("high image count");
    expect(text).toContain("301");
  });
});
