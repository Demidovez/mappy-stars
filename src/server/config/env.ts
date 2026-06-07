/**
 * Typed environment access — replaces NestJS ConfigModule/ConfigService.
 * `requireEnv` throws on missing required vars (mirrors `getOrThrow`).
 */

export function getEnv(name: string): string | undefined {
  const value = process.env[name];

  if (value === undefined) {
    return undefined;
  }

  return value;
}

export function requireEnv(name: string): string {
  const value = process.env[name];

  if (value === undefined || value === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function getEnvNumber(name: string, fallback: number): number {
  const raw = process.env[name];

  if (raw === undefined || raw === "") {
    return fallback;
  }

  const parsed = Number(raw);

  return Number.isFinite(parsed) ? parsed : fallback;
}

export function getEnvBool(name: string): boolean {
  const raw = process.env[name];

  return raw === "true" || raw === "1";
}
