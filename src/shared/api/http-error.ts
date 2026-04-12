export class ApiRequestError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.body = body;
  }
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
    const parts = message.filter(
      (item): item is string =>
        typeof item === "string" && item.trim().length > 0,
    );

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
