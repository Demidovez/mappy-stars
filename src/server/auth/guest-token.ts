import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function generateGuestToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashGuestToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function verifyGuestToken(token: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashGuestToken(token), "utf8");
  const expected = Buffer.from(expectedHash, "utf8");

  if (actual.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(actual, expected);
}

export function readGuestTokenHeader(req: Request): null | string {
  return req.headers.get("x-guest-token");
}
