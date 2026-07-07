import { afterEach, describe, expect, it, vi } from "vitest";

import { type ProjectRow } from "@/server/db/types";
import { loadExportFontRegistry } from "@/server/modules/export/load-export-font-registry";

const cssWithFont = `
@font-face {
  font-family: 'Roboto';
  src: url(https://fonts.gstatic.com/s/roboto/v30/font.ttf) format('truetype');
}
`;

function textProject(family: string, fontWeight = 400): ProjectRow {
  return {
    config: {
      background: { color: "#ffffff" },
      elements: [
        {
          config: {
            align: "center",
            color: "#000000",
            fontFamily: family,
            fontSize: 32,
            fontWeight,
            text: "Hello",
          },
          height: 100,
          id: "text-1",
          layerOrder: 0,
          type: "text",
          visible: true,
          width: 400,
          x: 0,
          y: 0,
        },
      ],
      height: 800,
      width: 600,
    },
    name: "Test",
  } as unknown as ProjectRow;
}

describe("loadExportFontRegistry", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns an empty registry when stylesheet is unavailable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 404 }))),
    );

    const registry = await loadExportFontRegistry(textProject("Roboto", 400));

    expect(registry.size).toBe(0);
  });

  it("skips fonts that fail to parse", async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

      if (url.includes("fonts.googleapis.com")) {
        return Promise.resolve(new Response(cssWithFont, { status: 200 }));
      }

      return Promise.resolve(new Response(Buffer.from("not-a-font"), { status: 200 }));
    });

    vi.stubGlobal("fetch", fetchMock);

    const registry = await loadExportFontRegistry(textProject("Roboto", 400));

    expect(registry.size).toBe(0);
  });
});
