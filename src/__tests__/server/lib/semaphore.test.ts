import { describe, expect, it } from "vitest";

import { createSemaphore } from "@/server/lib/semaphore";

function deferred() {
  let resolve!: () => void;

  const promise = new Promise<void>((res) => {
    resolve = res;
  });

  return { promise, resolve };
}

describe("createSemaphore", () => {
  it("never runs more than `max` tasks at once and queues the rest", async () => {
    const sem = createSemaphore(2);

    let active = 0;
    let maxActive = 0;

    const gates = [deferred(), deferred(), deferred(), deferred()];

    const tasks = gates.map((gate) =>
      sem.run(async () => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        await gate.promise;
        active -= 1;
      }),
    );

    // Let the first batch acquire slots, then release everything.
    await Promise.resolve();
    expect(active).toBe(2);

    gates.forEach((gate) => gate.resolve());
    await Promise.all(tasks);

    expect(maxActive).toBe(2);
  });

  it("serializes fully when max is 1", async () => {
    const sem = createSemaphore(1);

    let active = 0;
    let maxActive = 0;

    const gate = deferred();

    const first = sem.run(async () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await gate.promise;
      active -= 1;
    });

    const second = sem.run(() => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      active -= 1;

      return Promise.resolve();
    });

    await Promise.resolve();
    gate.resolve();
    await Promise.all([first, second]);

    expect(maxActive).toBe(1);
  });

  it("coerces a non-positive or fractional max to at least 1 slot", async () => {
    const sem = createSemaphore(0);

    let active = 0;
    let maxActive = 0;

    const gate = deferred();

    const first = sem.run(async () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await gate.promise;
      active -= 1;
    });

    const second = sem.run(() => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      active -= 1;

      return Promise.resolve();
    });

    await Promise.resolve();
    gate.resolve();
    await Promise.all([first, second]);

    expect(maxActive).toBe(1);
  });

  it("returns the task result and frees the slot after a rejection", async () => {
    const sem = createSemaphore(1);

    await expect(sem.run(() => Promise.reject(new Error("boom")))).rejects.toThrow("boom");

    // A rejected task must release its slot so the gate isn't permanently held.
    await expect(sem.run(() => Promise.resolve("ok"))).resolves.toBe("ok");
  });
});
