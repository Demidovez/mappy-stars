import { describe, expect, it } from "vitest";

import { combineDelivery } from "@/server/modules/notifications/delivery";

describe("combineDelivery", () => {
  it("returns ok when any channel succeeds", () => {
    expect(combineDelivery({ ok: false, error: "network" }, { ok: true })).toEqual({ ok: true });
  });

  it("returns config when all channels are unconfigured", () => {
    expect(combineDelivery({ ok: false, error: "config" }, { ok: false, error: "config" })).toEqual({
      ok: false,
      error: "config",
    });
  });

  it("returns network when at least one channel fails with network", () => {
    expect(combineDelivery({ ok: false, error: "network" }, { ok: false, error: "config" })).toEqual({
      ok: false,
      error: "network",
    });
  });

  it("returns config for empty results (vacuously all config)", () => {
    expect(combineDelivery()).toEqual({ ok: false, error: "config" });
  });
});
