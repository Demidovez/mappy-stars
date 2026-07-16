import { describe, expect, it } from "vitest";

import { type AppwriteRow, mapRow, rowParsers, toRowData } from "@/server/db/rows";

function makeRow(overrides: Record<string, unknown> = {}): AppwriteRow {
  return {
    $id: "row-1",
    $createdAt: "2026-01-02T03:04:05.000Z",
    $updatedAt: "2026-01-03T06:07:08.000Z",
    $databaseId: "db",
    $tableId: "table",
    $permissions: [],
    $sequence: 7,
    ...overrides,
  } as unknown as AppwriteRow;
}

describe("mapRow", () => {
  it("maps $id to id and parses system timestamps into Dates", () => {
    const mapped = mapRow<{ createdAt: Date; id: string; updatedAt: Date }>(makeRow());

    expect(mapped.id).toBe("row-1");
    expect(mapped.createdAt).toEqual(new Date("2026-01-02T03:04:05.000Z"));
    expect(mapped.updatedAt).toEqual(new Date("2026-01-03T06:07:08.000Z"));
  });

  it("drops Appwrite system fields but keeps custom columns", () => {
    const mapped = mapRow<{ id: string }>(makeRow({ name: "poster", count: 2 }));

    expect(mapped).not.toHaveProperty("$id");
    expect(mapped).not.toHaveProperty("$databaseId");
    expect(mapped).not.toHaveProperty("$tableId");
    expect(mapped).not.toHaveProperty("$permissions");
    expect(mapped).not.toHaveProperty("$sequence");
    expect(mapped).toMatchObject({ name: "poster", count: 2 });
  });

  it("omits createdAt/updatedAt when system timestamps are not strings", () => {
    const mapped = mapRow<{ id: string }>(makeRow({ $createdAt: undefined, $updatedAt: null }));

    expect(mapped).not.toHaveProperty("createdAt");
    expect(mapped).not.toHaveProperty("updatedAt");
  });
});

describe("toRowData", () => {
  it("skips undefined values entirely", () => {
    expect(toRowData({ kept: 1, dropped: undefined })).toEqual({ kept: 1 });
  });

  it("keeps null values", () => {
    expect(toRowData({ cleared: null })).toEqual({ cleared: null });
  });

  it("serializes Date values to ISO strings", () => {
    expect(toRowData({ at: new Date("2026-05-06T07:08:09.000Z") })).toEqual({
      at: "2026-05-06T07:08:09.000Z",
    });
  });

  it("serializes objects and arrays as JSON strings", () => {
    expect(toRowData({ config: { a: 1 }, tags: ["x", "y"] })).toEqual({
      config: '{"a":1}',
      tags: '["x","y"]',
    });
  });

  it("passes primitives through unchanged", () => {
    expect(toRowData({ s: "text", n: 5, b: false })).toEqual({ s: "text", n: 5, b: false });
  });
});

describe("rowParsers.parseDate", () => {
  it("returns Date instances unchanged", () => {
    const date = new Date("2026-01-01T00:00:00.000Z");

    expect(rowParsers.parseDate(date)).toBe(date);
  });

  it("parses strings and numbers", () => {
    expect(rowParsers.parseDate("2026-01-01T00:00:00.000Z")).toEqual(new Date("2026-01-01T00:00:00.000Z"));
    expect(rowParsers.parseDate(1000)).toEqual(new Date(1000));
  });

  it("falls back to the epoch for unparseable values", () => {
    expect(rowParsers.parseDate(null)).toEqual(new Date(0));
    expect(rowParsers.parseDate({})).toEqual(new Date(0));
  });
});

describe("rowParsers.parseNullableDate", () => {
  it("returns null for null, undefined and empty string", () => {
    expect(rowParsers.parseNullableDate(null)).toBeNull();
    expect(rowParsers.parseNullableDate(undefined)).toBeNull();
    expect(rowParsers.parseNullableDate("")).toBeNull();
  });

  it("parses a present value as a Date", () => {
    expect(rowParsers.parseNullableDate("2026-02-03T00:00:00.000Z")).toEqual(new Date("2026-02-03T00:00:00.000Z"));
  });
});

describe("rowParsers.parseJsonObject", () => {
  it("parses a JSON object string", () => {
    expect(rowParsers.parseJsonObject('{"a":1,"b":"x"}')).toEqual({ a: 1, b: "x" });
  });

  it("returns {} for JSON strings that are not plain objects", () => {
    expect(rowParsers.parseJsonObject("[1,2]")).toEqual({});
    expect(rowParsers.parseJsonObject('"text"')).toEqual({});
    expect(rowParsers.parseJsonObject("null")).toEqual({});
  });

  it("returns {} for invalid JSON", () => {
    expect(rowParsers.parseJsonObject("{not json")).toEqual({});
  });

  it("returns plain objects unchanged and {} for arrays and scalars", () => {
    const obj = { a: 1 };

    expect(rowParsers.parseJsonObject(obj)).toBe(obj);
    expect(rowParsers.parseJsonObject([1])).toEqual({});
    expect(rowParsers.parseJsonObject(42)).toEqual({});
    expect(rowParsers.parseJsonObject(null)).toEqual({});
  });
});
