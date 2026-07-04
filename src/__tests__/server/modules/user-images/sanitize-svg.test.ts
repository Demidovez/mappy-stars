import { describe, expect, it } from "vitest";

import { sanitizeSvgBuffer } from "@/server/modules/user-images/sanitize-svg";

function clean(svg: string): string {
  const out = sanitizeSvgBuffer(Buffer.from(svg, "utf8"));

  return out ? out.toString("utf8") : "";
}

describe("sanitizeSvgBuffer", () => {
  it("keeps benign visual SVG content", () => {
    const result = clean(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="red"/></svg>',
    );

    expect(result).toContain("<svg");
    expect(result).toContain("rect");
    expect(result).toContain("fill");
  });

  it("strips <script> elements", () => {
    const result = clean('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect/></svg>');

    expect(result.toLowerCase()).not.toContain("<script");
    expect(result.toLowerCase()).not.toContain("alert(1)");
    expect(result).toContain("<svg");
  });

  it("strips inline event handlers", () => {
    const result = clean('<svg xmlns="http://www.w3.org/2000/svg"><rect onload="alert(1)" onclick="steal()"/></svg>');

    expect(result.toLowerCase()).not.toContain("onload");
    expect(result.toLowerCase()).not.toContain("onclick");
    expect(result.toLowerCase()).not.toContain("alert");
  });

  it("strips <foreignObject> (HTML-in-SVG escape hatch)", () => {
    const result = clean(
      '<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><body xmlns="http://www.w3.org/1999/xhtml"><img src=x onerror="alert(1)"></body></foreignObject></svg>',
    );

    expect(result.toLowerCase()).not.toContain("foreignobject");
    expect(result.toLowerCase()).not.toContain("onerror");
  });

  it("strips javascript: hrefs", () => {
    const result = clean('<svg xmlns="http://www.w3.org/2000/svg"><a href="javascript:alert(1)"><rect/></a></svg>');

    expect(result.toLowerCase()).not.toContain("javascript:");
  });

  it("returns null for input with no usable <svg> root", () => {
    expect(sanitizeSvgBuffer(Buffer.from("<script>alert(1)</script>", "utf8"))).toBeNull();
    expect(sanitizeSvgBuffer(Buffer.from("not markup at all", "utf8"))).toBeNull();
  });
});
