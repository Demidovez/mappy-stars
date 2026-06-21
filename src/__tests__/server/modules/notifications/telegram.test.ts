import { describe, expect, it } from "vitest";

import { escapeHtml } from "@/server/modules/notifications/telegram";

describe("escapeHtml", () => {
  it("escapes & to &amp;", () => {
    expect(escapeHtml("a & b")).toBe("a &amp; b");
  });

  it("escapes < to &lt;", () => {
    expect(escapeHtml("<tag>")).toBe("&lt;tag&gt;");
  });

  it("escapes > to &gt;", () => {
    expect(escapeHtml("a > b")).toBe("a &gt; b");
  });

  it("handles strings without special chars", () => {
    expect(escapeHtml("hello world")).toBe("hello world");
  });

  it("handles mixed content", () => {
    expect(escapeHtml("Tom & Jerry <friends>")).toBe("Tom &amp; Jerry &lt;friends&gt;");
  });
});
