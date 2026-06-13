import { getServerAccountWithJwt } from "@/server/appwrite/client";

import { getAuthTokenFromRequest } from "./auth-cookie";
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
  const token = getAuthTokenFromRequest(req);

  if (!token) {
    throw new UnauthorizedError();
  }

  return verifyAuthToken(token);
}

export async function verifyAuthToken(token: string): Promise<AuthenticatedUser> {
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
