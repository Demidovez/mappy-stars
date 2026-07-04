import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCheckoutDialogLifecycle } from "@/shared/hooks/useCheckoutDialogLifecycle";

const refreshProfile = vi.fn(() => Promise.resolve());
const applyBillingSnapshot = vi.fn();
const openFreemiusCheckout = vi.fn(() => Promise.resolve({ purchaseCompleted: false }));
const toastSuccess = vi.fn();
const toastError = vi.fn();

vi.mock("@/entities/user", () => ({
  useAuth: () => ({ applyBillingSnapshot, refreshProfile }),
}));

vi.mock("@/shared/hooks/useFreemiusCheckout", () => ({
  useFreemiusCheckout: () => ({ openFreemiusCheckout }),
}));

vi.mock("sonner", () => ({
  toast: {
    error: (...args: unknown[]) => {
      toastError(...args);
    },
    success: (...args: unknown[]) => {
      toastSuccess(...args);
    },
  },
}));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;

  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, reject, resolve };
}

function keyboardEvent() {
  const preventDefault = vi.fn();

  return { event: { preventDefault } as unknown as KeyboardEvent, preventDefault };
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useCheckoutDialogLifecycle", () => {
  it("applies the billing snapshot, refreshes, closes, and toasts on a direct completion", async () => {
    const onOpenChange = vi.fn();
    const onComplete = vi.fn();
    const { result } = renderHook(() => useCheckoutDialogLifecycle({ onOpenChange, open: true }));

    await act(async () => {
      await result.current.runCheckout({
        onComplete,
        purchase: () => Promise.resolve({ credits: 42, currentTier: "plus", status: "completed" as const }),
      });
    });

    expect(applyBillingSnapshot).toHaveBeenCalledWith(expect.objectContaining({ credits: 42 }));
    expect(refreshProfile).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(toastSuccess).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(result.current.checkoutInProgress).toBe(false);
  });

  it("reports the failure and shows an error toast without closing the dialog", async () => {
    const onOpenChange = vi.fn();
    const onFailure = vi.fn();
    const { result } = renderHook(() => useCheckoutDialogLifecycle({ onOpenChange, open: true }));

    await act(async () => {
      await result.current.runCheckout({
        onFailure,
        purchase: () => Promise.reject(new Error("card declined")),
      });
    });

    expect(onFailure).toHaveBeenCalledTimes(1);
    expect(toastError).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(result.current.checkoutInProgress).toBe(false);
  });

  it("blocks Escape/backdrop dismissal while a purchase is in flight", async () => {
    const onOpenChange = vi.fn();
    const { result } = renderHook(() => useCheckoutDialogLifecycle({ onOpenChange, open: true }));
    const gate = deferred<{ credits: number; currentTier: string; status: "completed" }>();

    let runPromise: Promise<void>;

    act(() => {
      runPromise = result.current.runCheckout({ purchase: () => gate.promise });
    });

    // Purchase pending → checkoutInProgress, so a stray Escape must be swallowed.
    expect(result.current.checkoutInProgress).toBe(true);

    const escape = keyboardEvent();

    result.current.handleEscapeKeyDown(escape.event);
    expect(escape.preventDefault).toHaveBeenCalledTimes(1);

    await act(async () => {
      gate.resolve({ credits: 1, currentTier: "free", status: "completed" });
      await runPromise;
    });

    // Settled → dismissal is allowed again.
    const afterEscape = keyboardEvent();

    result.current.handleEscapeKeyDown(afterEscape.event);
    expect(afterEscape.preventDefault).not.toHaveBeenCalled();
  });

  it("ignores an outside-dismiss fired within the open guard window, then allows it after", () => {
    const onOpenChange = vi.fn();
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(10_000);
    const { result } = renderHook(() => useCheckoutDialogLifecycle({ onOpenChange, open: true }));

    // Immediately after open (same tick) the guard swallows the dismiss.
    act(() => {
      result.current.handleDialogOpenChange(false);
    });
    expect(onOpenChange).not.toHaveBeenCalled();

    // Past the guard window, the dismiss goes through.
    nowSpy.mockReturnValue(10_000 + 500);
    act(() => {
      result.current.handleDialogOpenChange(false);
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
