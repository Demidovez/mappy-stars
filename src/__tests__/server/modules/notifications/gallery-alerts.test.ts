import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  sendGalleryHighCountAlert,
  sendGalleryLargeUploadAlert,
  sendNewUserRegistrationAlert,
} from "@/server/modules/notifications/notifications-service";
import * as telegram from "@/server/modules/notifications/telegram";

const TEST_USER_ID = "user-1";
const TEST_EMAIL = "user@example.com";
const TEST_TIER = "PLUS";

describe("gallery notifications", () => {
  beforeEach(() => {
    vi.spyOn(telegram, "sendTelegramMessage").mockResolvedValue({ ok: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sendGalleryLargeUploadAlert posts to Telegram", async () => {
    await sendGalleryLargeUploadAlert({
      userId: TEST_USER_ID,
      email: TEST_EMAIL,
      displayName: "Demo",
      subscriptionTier: TEST_TIER,
      fileName: "big.png",
      sizeBytes: 250 * 1024 * 1024,
    });

    expect(telegram.sendTelegramMessage).toHaveBeenCalledTimes(1);

    const text = vi.mocked(telegram.sendTelegramMessage).mock.calls[0]?.[0] ?? "";

    expect(text).toContain("Large gallery upload");
    expect(text).toContain(TEST_EMAIL);
  });

  it("sendGalleryHighCountAlert posts to Telegram", async () => {
    await sendGalleryHighCountAlert({
      userId: TEST_USER_ID,
      email: TEST_EMAIL,
      subscriptionTier: TEST_TIER,
      count: 301,
    });

    expect(telegram.sendTelegramMessage).toHaveBeenCalledTimes(1);

    const text = vi.mocked(telegram.sendTelegramMessage).mock.calls[0]?.[0] ?? "";

    expect(text).toContain("high image count");
    expect(text).toContain("301");
  });

  it("sendNewUserRegistrationAlert posts to Telegram", async () => {
    await sendNewUserRegistrationAlert({
      userId: TEST_USER_ID,
      email: TEST_EMAIL,
      displayName: "Demo User",
    });

    expect(telegram.sendTelegramMessage).toHaveBeenCalledTimes(1);

    const text = vi.mocked(telegram.sendTelegramMessage).mock.calls[0]?.[0] ?? "";

    expect(text).toContain("New user registration");
    expect(text).toContain(TEST_EMAIL);
    expect(text).toContain("Demo User");
  });
});
