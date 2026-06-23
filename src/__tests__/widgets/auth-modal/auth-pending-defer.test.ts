import { describe, expect, it } from "vitest";

import { isDeferredAuthStep, shouldDeferAuthPendingActions } from "@/widgets/auth-modal/auth-pending-defer";

describe("auth-pending-defer", () => {
  it("defers while welcome-back or profile steps are open", () => {
    expect(shouldDeferAuthPendingActions(true, "existingAccountNotice")).toBe(true);
    expect(shouldDeferAuthPendingActions(true, "profileName")).toBe(true);
    expect(isDeferredAuthStep("existingAccountNotice")).toBe(true);
  });

  it("does not defer for credential or otp steps", () => {
    expect(shouldDeferAuthPendingActions(true, "credentials")).toBe(false);
    expect(shouldDeferAuthPendingActions(true, "otp")).toBe(false);
  });

  it("does not defer when the auth modal is closed", () => {
    expect(shouldDeferAuthPendingActions(false, "existingAccountNotice")).toBe(false);
  });
});
