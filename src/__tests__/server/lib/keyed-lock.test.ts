import { describe, expect, it } from "vitest";

import { withKeyedLock } from "@/server/lib/keyed-lock";

function deferred() {
  let resolve!: () => void;

  const promise = new Promise<void>((res) => {
    resolve = res;
  });

  return { promise, resolve };
}

describe("withKeyedLock", () => {
  it("serializes work sharing a key", async () => {
    let active = 0;
    let maxActive = 0;

    const order: string[] = [];
    const gate = deferred();

    const first = withKeyedLock("k", async () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      order.push("a");
      await gate.promise;
      active -= 1;
    });

    const second = withKeyedLock("k", () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      order.push("b");
      active -= 1;

      return Promise.resolve();
    });

    await Promise.resolve();
    gate.resolve();
    await Promise.all([first, second]);

    expect(maxActive).toBe(1);
    expect(order).toEqual(["a", "b"]);
  });

  it("runs different keys concurrently", async () => {
    let active = 0;
    let maxActive = 0;

    const gate = deferred();

    const first = withKeyedLock("k1", async () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await gate.promise;
      active -= 1;
    });

    const second = withKeyedLock("k2", () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      active -= 1;

      return Promise.resolve();
    });

    await Promise.resolve();
    gate.resolve();
    await Promise.all([first, second]);

    expect(maxActive).toBe(2);
  });

  it("returns the callback result and keeps the chain alive after a rejection", async () => {
    await expect(withKeyedLock("k", () => Promise.reject(new Error("boom")))).rejects.toThrow("boom");

    await expect(withKeyedLock("k", () => Promise.resolve("ok"))).resolves.toBe("ok");
  });
});
