/**
 * Bounded-concurrency gate. Caps how many heavy tasks run at once; excess callers
 * queue (FIFO) and resume as slots free. Used to keep CPU/memory-heavy renders
 * (jsdom + Celestial + resvg) from piling up and exhausting a single container.
 *
 * State is per-process — it does not coordinate across replicas.
 */
export type Semaphore = {
  run: <T>(task: () => Promise<T>) => Promise<T>;
};

export function createSemaphore(max: number): Semaphore {
  const limit = Math.max(1, Math.floor(max));

  let active = 0;

  const waiters: Array<() => void> = [];

  function release(): void {
    const next = waiters.shift();

    if (next) {
      next();

      return;
    }

    active -= 1;
  }

  async function run<T>(task: () => Promise<T>): Promise<T> {
    if (active >= limit) {
      await new Promise<void>((resolve) => waiters.push(resolve));
    } else {
      active += 1;
    }

    try {
      return await task();
    } finally {
      release();
    }
  }

  return { run };
}
