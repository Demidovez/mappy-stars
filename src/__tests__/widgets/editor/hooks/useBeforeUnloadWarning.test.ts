import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useBeforeUnloadWarning } from "@/widgets/editor/hooks/useBeforeUnloadWarning";

function fireBeforeUnload(): boolean {
  const event = new Event("beforeunload", { cancelable: true });

  window.dispatchEvent(event);

  return event.defaultPrevented;
}

describe("useBeforeUnloadWarning", () => {
  it("prompts (prevents unload) while there are unsaved changes", () => {
    renderHook(() => useBeforeUnloadWarning(true));

    expect(fireBeforeUnload()).toBe(true);
  });

  it("does not prompt when there are no unsaved changes", () => {
    renderHook(() => useBeforeUnloadWarning(false));

    expect(fireBeforeUnload()).toBe(false);
  });

  it("stops prompting once changes are saved (listener removed)", () => {
    const { rerender } = renderHook(({ dirty }) => useBeforeUnloadWarning(dirty), {
      initialProps: { dirty: true },
    });

    expect(fireBeforeUnload()).toBe(true);

    rerender({ dirty: false });

    expect(fireBeforeUnload()).toBe(false);
  });
});
