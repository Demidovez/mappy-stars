import { useAuth } from "@/entities/user";

export function getClientAdminUserId(): null | string {
  const value = process.env.NEXT_PUBLIC_ADMIN_USER_ID?.trim();

  return value || null;
}

export function isClientAdminUserId(userId: string | undefined): boolean {
  if (!userId) {
    return false;
  }

  const adminUserId = getClientAdminUserId();

  return Boolean(adminUserId && adminUserId === userId);
}

export function useIsAdmin(): boolean {
  const { session } = useAuth();

  return isClientAdminUserId(session?.user.id);
}
