/**
 * Read JWT `exp` for scheduling refresh only. Do not trust other payload fields for authorization.
 */
export function getJwtExpirySeconds(accessToken: string): null | number {
  const parts = accessToken.split(".");

  if (parts.length < 2) {
    return null;
  }

  try {
    const base64 = (parts[1] ?? "").replace(/-/g, "+").replace(/_/g, "/");
    const pad = base64.length % 4;
    const padded = pad ? base64 + "=".repeat(4 - pad) : base64;
    const json = atob(padded);
    const payload = JSON.parse(json) as { exp?: unknown };

    return typeof payload.exp === "number" ? payload.exp : null;
  } catch {
    return null;
  }
}
