import { describe, expect, it } from "vitest";

import { buildUpstreamQueryAttempts } from "@/shared/lib/google-fonts/fetch-stylesheet";

describe("buildUpstreamQueryAttempts", () => {
  it("returns a single attempt when text is absent", () => {
    expect(buildUpstreamQueryAttempts("family=Roboto&display=swap")).toEqual(["family=Roboto&display=swap"]);
  });

  it("retries without text when the first attempt includes a text subset", () => {
    expect(buildUpstreamQueryAttempts("family=Roboto&text=Roboto&display=swap")).toEqual([
      "family=Roboto&text=Roboto&display=swap",
      "family=Roboto&display=swap",
    ]);
  });
});
