import { describe, expect, it } from "vitest";

import { BadRequestError } from "@/server/http/errors";
import { assertSessionSecret } from "@/server/modules/auth/session-guards";

describe("assertSessionSecret", () => {
  it("throws BadRequestError for undefined, null, and blank secrets", () => {
    for (const secret of [undefined, null, "", "   "]) {
      expect(() => assertSessionSecret(secret)).toThrow(BadRequestError);
    }
  });

  it("does not throw for non-empty secrets", () => {
    expect(() => assertSessionSecret("session-secret")).not.toThrow();
    expect(() => assertSessionSecret("  session-secret  ")).not.toThrow();
  });
});
