import type { Models } from "node-appwrite";

export type AppwriteRow = Models.Row & Record<string, unknown>;

function parseDate(value: unknown): Date {
  if (value instanceof Date) {
    return value;
  }

  if (typeof value === "string" || typeof value === "number") {
    return new Date(value);
  }

  return new Date(0);
}

function parseNullableDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return parseDate(value);
}

function parseJsonObject(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;

      return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }

  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return {};
}

export function mapRow<T extends { id: string }>(row: AppwriteRow): T {
  const {
    $id,
    $createdAt,
    $updatedAt,
    $databaseId: _databaseId,
    $tableId: _tableId,
    $permissions: _permissions,
    $sequence: _sequence,
    ...rest
  } = row;

  return {
    id: $id,
    ...rest,
    ...(typeof $createdAt === "string" ? { createdAt: parseDate($createdAt) } : {}),
    ...(typeof $updatedAt === "string" ? { updatedAt: parseDate($updatedAt) } : {}),
  } as unknown as T;
}

export function toRowData(data: Record<string, unknown>): Record<string, unknown> {
  const output: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) {
      continue;
    }

    if (value instanceof Date) {
      output[key] = value.toISOString();
      continue;
    }

    if (value !== null && typeof value === "object") {
      output[key] = JSON.stringify(value);
      continue;
    }

    output[key] = value;
  }

  return output;
}

export const rowParsers = {
  parseDate,
  parseNullableDate,
  parseJsonObject,
};
