import { describe, expect, it } from "vitest";

import { getRequestLocale } from "@/server/http/request-locale";

describe("getRequestLocale", () => {
  it("returns locale from cookie", () => {
    const req = new Request("http://localhost", {
      headers: { cookie: "mappy-stars-locale=ru" },
    });

    expect(getRequestLocale(req)).toBe("ru");
  });

  it("returns en from cookie when set to en", () => {
    const req = new Request("http://localhost", {
      headers: { cookie: "mappy-stars-locale=en" },
    });

    expect(getRequestLocale(req)).toBe("en");
  });

  it("falls back to accept-language for ru", () => {
    const req = new Request("http://localhost", {
      headers: { "accept-language": "ru-RU,ru;q=0.9" },
    });

    expect(getRequestLocale(req)).toBe("ru");
  });

  it("defaults to en when no preference is given", () => {
    const req = new Request("http://localhost");

    expect(getRequestLocale(req)).toBe("en");
  });
});
