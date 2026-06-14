import { trackUmamiEvent } from "@/shared/lib/umami";

type DebouncedTrack = {
  flush: () => void;
  track: (name: string, data?: Record<string, unknown>) => void;
};

export function createDebouncedUmamiTrack(delayMs = 400): DebouncedTrack {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let pendingName: string | undefined;
  let pendingData: Record<string, unknown> | undefined;

  const flush = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = undefined;
    }

    if (!pendingName) {
      return;
    }

    trackUmamiEvent(pendingName, pendingData);
    pendingName = undefined;
    pendingData = undefined;
  };

  const track = (name: string, data?: Record<string, unknown>) => {
    pendingName = name;
    pendingData = data;

    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(flush, delayMs);
  };

  return { flush, track };
}
