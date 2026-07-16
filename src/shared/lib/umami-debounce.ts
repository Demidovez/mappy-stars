import { trackUmamiEvent } from "@/shared/lib/umami";

type DebouncedTrack = {
  flush: () => void;
  track: (name: string, data?: Record<string, unknown>) => void;
};

/**
 * Coalesces rapid identical analytics events (e.g. color/opacity slider drags).
 * Pending entries are keyed by event name so different events do not cancel each other;
 * repeated calls with the same name keep the latest payload and reset the timer.
 */
export function createDebouncedUmamiTrack(delayMs = 400): DebouncedTrack {
  const pending = new Map<string, Record<string, unknown> | undefined>();
  const timeouts = new Map<string, ReturnType<typeof setTimeout>>();

  const flushName = (name: string) => {
    const timeoutId = timeouts.get(name);

    if (timeoutId) {
      clearTimeout(timeoutId);
      timeouts.delete(name);
    }

    if (!pending.has(name)) {
      return;
    }

    const data = pending.get(name);

    pending.delete(name);
    trackUmamiEvent(name, data);
  };

  const flush = () => {
    for (const name of [...pending.keys()]) {
      flushName(name);
    }
  };

  const track = (name: string, data?: Record<string, unknown>) => {
    pending.set(name, data);

    const existing = timeouts.get(name);

    if (existing) {
      clearTimeout(existing);
    }

    timeouts.set(
      name,
      setTimeout(() => {
        flushName(name);
      }, delayMs),
    );
  };

  return { flush, track };
}
