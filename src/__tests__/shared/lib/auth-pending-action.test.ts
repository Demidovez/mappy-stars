import { afterEach, describe, expect, it, vi } from "vitest";

import {
  clearAuthPendingAction,
  consumeAndRunAuthPendingAction,
  consumeAuthPendingAction,
  readAuthPendingAction,
  registerAuthPendingActionHandler,
  restoreAuthPendingAction,
  writeAuthPendingAction,
} from "@/shared/lib/auth-pending-action";

describe("auth-pending-action", () => {
  const cleanups: Array<() => void> = [];

  afterEach(() => {
    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }

    clearAuthPendingAction();
    sessionStorage.clear();
  });

  it("persists and consumes a pending action id", () => {
    writeAuthPendingAction("plus_checkout");

    expect(readAuthPendingAction()).toBe("plus_checkout");
    expect(consumeAuthPendingAction()).toBe("plus_checkout");
    expect(readAuthPendingAction()).toBeNull();
  });

  it("runs a registered handler after consume", async () => {
    const handler = vi.fn(() => true);

    cleanups.push(registerAuthPendingActionHandler("plus_checkout", handler));
    writeAuthPendingAction("plus_checkout");

    await expect(consumeAndRunAuthPendingAction()).resolves.toBe(true);
    expect(handler).toHaveBeenCalledOnce();
    expect(readAuthPendingAction()).toBeNull();
  });

  it("keeps pending action when handler is not registered yet", async () => {
    writeAuthPendingAction("plus_checkout");

    await expect(consumeAndRunAuthPendingAction()).resolves.toBe(false);
    expect(readAuthPendingAction()).toBe("plus_checkout");
  });

  it("restores pending action when handler reports it is not ready", async () => {
    const handler = vi.fn(() => false);

    cleanups.push(registerAuthPendingActionHandler("plus_checkout", handler));
    writeAuthPendingAction("plus_checkout");

    await expect(consumeAndRunAuthPendingAction()).resolves.toBe(false);
    expect(handler).toHaveBeenCalledOnce();
    expect(readAuthPendingAction()).toBe("plus_checkout");
  });

  it("restores pending action from oauth query param", () => {
    restoreAuthPendingAction("plus_checkout");

    expect(readAuthPendingAction()).toBe("plus_checkout");
  });
});
