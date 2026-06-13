import { getSupabaseAuthClient } from "@/server/supabase/client";

import { UnauthorizedError } from "./errors";

export interface AuthenticatedUser {
  email: string;
  userId: string;
  displayName?: string;
}

/**
 * Parses the Supabase access token from Authorization and verifies it against
 * Supabase Auth. The returned user id is auth.users.id.
 */
export async function getAuthUser(req: Request): Promise<AuthenticatedUser> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;

  if (!token) {
    throw new UnauthorizedError();
  }

  const { data, error } = await getSupabaseAuthClient().auth.getUser(token);
  const authUser = data.user;

  if (error || !authUser?.email) {
    throw new UnauthorizedError();
  }

  const displayName = authUser.user_metadata.display_name;

  return {
    userId: authUser.id,
    email: authUser.email,
    displayName: typeof displayName === "string" ? displayName : undefined,
  };
}
