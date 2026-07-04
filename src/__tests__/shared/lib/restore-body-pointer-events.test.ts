import { afterEach, describe, expect, it } from "vitest";

import { restoreBodyPointerEventsIfStuck } from "@/shared/lib/restore-body-pointer-events";

describe("restoreBodyPointerEventsIfStuck", () => {
  afterEach(() => {
    document.body.style.pointerEvents = "";
  });

  it("clears a stuck Radix modal pointer-events lock", () => {
    document.body.style.pointerEvents = "none";

    restoreBodyPointerEventsIfStuck();

    expect(document.body.style.pointerEvents).toBe("");
  });

  it("does not change body styles when pointer events are already enabled", () => {
    document.body.style.pointerEvents = "";

    restoreBodyPointerEventsIfStuck();

    expect(document.body.style.pointerEvents).toBe("");
  });
});
