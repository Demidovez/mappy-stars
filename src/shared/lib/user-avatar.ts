export const DEFAULT_AVATAR_COLOR = "#22c55e";

const AVATAR_COLOR_PALETTE = [
  "#22c55e",
  "#3b82f6",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#14b8a6",
  "#ef4444",
  "#f97316",
] as const;

export function pickRandomAvatarColor(): string {
  const index = Math.floor(Math.random() * AVATAR_COLOR_PALETTE.length);

  return AVATAR_COLOR_PALETTE[index] ?? DEFAULT_AVATAR_COLOR;
}

export function resolveUserAvatarColor(color: null | string | undefined): string {
  return color ?? DEFAULT_AVATAR_COLOR;
}

export function displayNameFromEmailLocalPart(email: string): string {
  const localPart = email.split("@")[0]?.trim() ?? "";

  if (!localPart) {
    return "";
  }

  return localPart.charAt(0).toUpperCase() + localPart.slice(1);
}

export function formatPersonName(firstName?: string, lastName?: string): string | undefined {
  const first = firstName?.trim();
  const last = lastName?.trim();
  const parts = [first, last].filter((part): part is string => Boolean(part));

  if (parts.length === 0) {
    return undefined;
  }

  return parts.join(" ");
}

export function normalizeComparableDisplayName(name?: null | string): string {
  return (name ?? "").trim().replace(/\s+/g, " ");
}

export function getUserInitials(displayName: null | string | undefined, email: string): string {
  const name = displayName?.trim();

  if (name) {
    const parts = name.split(/\s+/).filter(Boolean);

    if (parts.length >= 2) {
      const first = parts[0]?.[0] ?? "";
      const last = parts[parts.length - 1]?.[0] ?? "";

      return `${first}${last}`.toUpperCase();
    }

    if (parts[0] && parts[0].length >= 2) {
      return parts[0].slice(0, 2).toUpperCase();
    }

    return (parts[0]?.[0] ?? "?").toUpperCase();
  }

  const localPart = email.split("@")[0]?.trim();

  if (localPart && localPart.length >= 2) {
    return localPart.slice(0, 2).toUpperCase();
  }

  return (localPart?.[0] ?? "?").toUpperCase();
}
