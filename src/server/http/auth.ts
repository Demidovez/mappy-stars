import { getServerAccountWithJwt, getServerAccountWithSession } from "@/server/appwrite/client";

import { getAuthTokenFromRequest } from "./auth-cookie";
import { UnauthorizedError } from "./errors";

export interface AuthenticatedUser {
  email: string;
  emailVerified: boolean;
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

export async function assertEmailVerified(req: Request): Promise<AuthenticatedUser> {
  return getAuthUser(req);
}

function toAuthenticatedUser(authUser: {
  $id: string;
  email?: string;
  emailVerification?: boolean;
  name?: string;
}): AuthenticatedUser {
  if (!authUser.email) {
    throw new UnauthorizedError();
  }

  return {
    displayName: authUser.name || undefined,
    email: authUser.email,
    emailVerified: authUser.emailVerification ?? false,
    userId: authUser.$id,
  };
}

export async function verifyAuthToken(token: string): Promise<AuthenticatedUser> {
  try {
    return toAuthenticatedUser(await getServerAccountWithJwt(token).get());
  } catch {
    throw new UnauthorizedError();
  }
}

export async function verifyAuthSession(sessionSecret: string): Promise<AuthenticatedUser> {
  try {
    return toAuthenticatedUser(await getServerAccountWithSession(sessionSecret).get());
  } catch {
    throw new UnauthorizedError();
  }
}
