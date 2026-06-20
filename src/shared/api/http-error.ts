export class ApiRequestError extends Error {
  readonly status: number;
  readonly body: unknown;
  readonly code?: string;
  readonly params?: Record<string, number | string>;

  constructor(message: string, status: number, body: unknown, code?: string) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.body = body;
    this.code = code ?? extractApiErrorCode(body);
    this.params = extractApiErrorParams(body);
  }
}

function extractApiErrorCode(body: unknown): string | undefined {
  if (!body || typeof body !== "object") {
    return undefined;
  }

  const record = body as Record<string, unknown>;
  const code = record.code;

  return typeof code === "string" && code.trim() ? code : undefined;
}

function extractApiErrorParams(body: unknown): Record<string, number | string> | undefined {
  if (!body || typeof body !== "object") {
    return undefined;
  }

  const raw = (body as Record<string, unknown>).params;

  if (!raw || typeof raw !== "object") {
    return undefined;
  }

  const params: Record<string, number | string> = {};

  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string" || typeof value === "number") {
      params[key] = value;
    }
  }

  return Object.keys(params).length > 0 ? params : undefined;
}

export function toErrorMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") {
    return fallback;
  }

  const record = body as Record<string, unknown>;
  const message = "message" in body ? record.message : undefined;

  if (typeof message === "string" && message.trim()) {
    return message;
  }

  if (Array.isArray(message)) {
    const parts = message.filter((item): item is string => typeof item === "string" && item.trim().length > 0);

    if (parts.length > 0) {
      return parts.join("\n");
    }
  }

  const error = "error" in body ? record.error : undefined;

  if (typeof error === "string" && error.trim()) {
    return error;
  }

  return fallback;
}
