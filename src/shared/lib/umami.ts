export type UmamiConfig = {
  host: string;
  websiteId: string;
};

declare global {
  interface Window {
    umami?: {
      identify: (id: Record<string, string> | string) => void;
      track: (event: string, data?: Record<string, unknown>) => void;
    };
  }
}

export function getUmamiConfig(): null | UmamiConfig {
  const host = process.env.NEXT_PUBLIC_UMAMI_HOST?.trim().replace(/\/$/, "");
  const websiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim();

  if (!host || !websiteId) {
    return null;
  }

  return { host, websiteId };
}

export function trackUmamiEvent(name: string, data?: Record<string, unknown>): void {
  if (typeof window === "undefined") {
    return;
  }

  window.umami?.track(name, data);
}
