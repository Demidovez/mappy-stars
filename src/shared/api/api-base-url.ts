/** Backend global prefix is `/api` (see Nest `setGlobalPrefix`). Env is the host origin, with or without `/api`. */
export function getApiBaseUrl(): string {
  const raw =
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_API_URL : null;

  const fallbackOrigin = "http://localhost:4000";
  const trimmed = (raw ?? fallbackOrigin).replace(/\/$/, "");

  if (trimmed.endsWith("/api")) {
    return trimmed;
  }

  return `${trimmed}/api`;
}
