import { getServerAccountWithJwt } from "@/server/appwrite/client";

import { UnauthorizedError } from "./errors";

export interface AuthenticatedUser {
  email: string;
  userId: string;
  displayName?: string;
}

/**
 * Parses the Appwrite JWT from Authorization and verifies it via Account API.
 */
export async function getAuthUser(req: Request): Promise<AuthenticatedUser> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;

  if (!token) {
    throw new UnauthorizedError();
  }

  try {
    const authUser = await getServerAccountWithJwt(token).get();

    if (!authUser.email) {
      throw new UnauthorizedError();
    }

    return {
      userId: authUser.$id,
      email: authUser.email,
      displayName: authUser.name || undefined,
    };
  } catch {
    throw new UnauthorizedError();
  }
}
