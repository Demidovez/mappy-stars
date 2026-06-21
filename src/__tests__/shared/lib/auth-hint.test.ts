import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { readAuthHint, writeAuthHint } from "@/shared/lib/auth-hint";

describe("authHint localStorage operations", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("defaults to guest", () => {
    expect(readAuthHint()).toBe("guest");
  });

  it("writes and reads authenticated", () => {
    writeAuthHint("authenticated");
    expect(readAuthHint()).toBe("authenticated");
  });

  it("returns guest for unknown values", () => {
    window.localStorage.setItem("mappy-stars-auth-hint", "unknown");
    expect(readAuthHint()).toBe("guest");
  });
});
