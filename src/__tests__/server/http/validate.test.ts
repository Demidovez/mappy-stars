import { describe, expect, it } from "vitest";
import { z } from "zod";

import { parseJson, parseQuery } from "@/server/http/validate";

describe("parseJson", () => {
  it("parses valid JSON body", async () => {
    const schema = z.object({ name: z.string() });

    const req = new Request("http://localhost", {
      method: "POST",
      body: JSON.stringify({ name: "test" }),
      headers: { "content-type": "application/json" },
    });

    const result = await parseJson(req, schema);

    expect(result).toEqual({ name: "test" });
  });

  it("throws BadRequestError for invalid body", async () => {
    const schema = z.object({ name: z.string() });

    const req = new Request("http://localhost", {
      method: "POST",
      body: JSON.stringify({ name: 123 }),
      headers: { "content-type": "application/json" },
    });

    await expect(parseJson(req, schema)).rejects.toThrow();
  });

  it("handles empty body gracefully with schema that accepts empty", async () => {
    const schema = z.object({}).strict();

    const req = new Request("http://localhost", {
      method: "POST",
      body: "",
      headers: { "content-type": "application/json" },
    });

    const result = await parseJson(req, schema);

    expect(result).toEqual({});
  });
});

describe("parseQuery", () => {
  it("parses query parameters", () => {
    const schema = z.object({ page: z.string(), limit: z.string() });
    const req = new Request("http://localhost?page=1&limit=10");
    const result = parseQuery(req, schema);

    expect(result).toEqual({ page: "1", limit: "10" });
  });

  it("throws BadRequestError for missing required params", () => {
    const schema = z.object({ page: z.string() });
    const req = new Request("http://localhost");

    expect(() => parseQuery(req, schema)).toThrow();
  });
});
