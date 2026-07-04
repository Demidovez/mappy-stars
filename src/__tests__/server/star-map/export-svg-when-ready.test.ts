import { afterEach, describe, expect, it, vi } from "vitest";

import { exportSvgWhenReady } from "@/server/star-map/render";

function svgOfLength(chars: number): string {
  return `<svg>${"x".repeat(Math.max(0, chars - 11))}</svg>`;
}

/** Fake Celestial whose exportSVG yields the next scripted SVG on each poll. */
function celestialYielding(lengths: number[]) {
  let index = 0;

  return {
    exportSVG: (cb: (svg: string) => void) => {
      const length = lengths[Math.min(index, lengths.length - 1)] ?? 0;

      index += 1;
      cb(length === 0 ? "" : svgOfLength(length));
    },
  };
}

describe("exportSvgWhenReady", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("resolves once the SVG length is stable across two polls (grows then settles)", async () => {
    vi.useFakeTimers();

    const promise = exportSvgWhenReady(celestialYielding([600, 900, 900]));

    await vi.advanceTimersByTimeAsync(200);

    await expect(promise).resolves.toContain("<svg>");
    await expect(promise).resolves.toHaveLength(900);
  });

  it("resolves immediately-stable output on the second poll", async () => {
    vi.useFakeTimers();

    const promise = exportSvgWhenReady(celestialYielding([700, 700]));

    await vi.advanceTimersByTimeAsync(200);

    await expect(promise).resolves.toHaveLength(700);
  });

  it("rejects when a valid SVG never appears before the timeout", async () => {
    vi.useFakeTimers();

    const promise = exportSvgWhenReady(celestialYielding([0]));
    const assertion = expect(promise).rejects.toThrow(/SVG export failed/);

    await vi.advanceTimersByTimeAsync(6000);
    await assertion;
  });
});
