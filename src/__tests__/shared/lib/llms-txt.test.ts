import { describe, expect, it } from "vitest";

import { HOME_FAQ_ITEMS } from "@/shared/lib/home-faq";
import { buildLlmsTxt } from "@/shared/lib/llms-txt";

describe("buildLlmsTxt", () => {
  it("includes product summary, pricing, FAQ, and public URLs", () => {
    const content = buildLlmsTxt();

    expect(content).toContain("# Mappy Stars");
    expect(content).toContain("## Product");
    expect(content).toContain("## Pricing (USD, one-time — no subscription)");
    expect(content).toContain("## FAQ");
    expect(content).toContain("https://mappy-stars.shoomit.com/");
    expect(content).toContain("https://mappy-stars.shoomit.com/privacy");
    expect(content).toContain("https://mappy-stars.shoomit.com/terms");
    expect(content).toContain("## Not public (do not crawl)");
    expect(content).toContain("/projects");
    expect(content).toContain("info@shoomit.com");
    expect(content.match(/### /g)?.length).toBe(HOME_FAQ_ITEMS.length);
  });
});
