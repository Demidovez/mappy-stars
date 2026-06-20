import { type z, type ZodType } from "zod";

import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { BadRequestError } from "./errors";

/**
 * Reproduces the NestJS global ValidationPipe ({ whitelist, transform,
 * forbidNonWhitelisted }). Use `.strict()` object schemas so unknown keys are
 * rejected with 400 and an array `message`, exactly like Nest.
 */
function flattenZodError(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.join(".");

    return path ? `${path}: ${issue.message}` : issue.message;
  });
}

export async function parseJson<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;

  try {
    raw = await req.json();
  } catch {
    // Express body-parser yields {} for an empty body; mirror that so optional
    // object DTOs accept empty requests and required ones fail validation.
    raw = {};
  }

  const result = schema.safeParse(raw);

  if (!result.success) {
    throw new BadRequestError(API_ERROR.VALIDATION_FAILED, { detail: flattenZodError(result.error) });
  }

  return result.data;
}

export function parseQuery<T>(req: Request, schema: ZodType<T>): T {
  const url = new URL(req.url);
  const obj: Record<string, string> = {};

  for (const [key, value] of url.searchParams.entries()) {
    obj[key] = value;
  }

  const result = schema.safeParse(obj);

  if (!result.success) {
    throw new BadRequestError(API_ERROR.VALIDATION_FAILED, { detail: flattenZodError(result.error) });
  }

  return result.data;
}
