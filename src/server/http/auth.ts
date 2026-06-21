import { getServerAccountWithJwt, getServerAccountWithSession } from "@/server/appwrite/client";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { getAuthTokenFromRequest } from "./auth-cookie";
import { ForbiddenError, UnauthorizedError } from "./errors";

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

  const user = await verifyAuthToken(token);

  if (!user.emailVerified) {
    throw new ForbiddenError(API_ERROR.AUTH_EMAIL_NOT_VERIFIED);
  }

  return user;
}

export async function assertEmailVerified(req: Request): Promise<AuthenticatedUser> {
  const user = await getAuthUser(req);

  if (!user.emailVerified) {
    throw new ForbiddenError(API_ERROR.AUTH_EMAIL_NOT_VERIFIED);
  }

  return user;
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
    userId: authUser.$id,
    email: authUser.email,
    emailVerified: authUser.emailVerification ?? false,
    displayName: authUser.name || undefined,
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
