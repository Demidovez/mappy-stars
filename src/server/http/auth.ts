import { verifyAccessToken } from "@/server/auth/tokens";

import { UnauthorizedError } from "./errors";

export interface AuthenticatedUser {
  email: string;
  userId: string;
}

/**
 * Replaces JwtAuthGuard + @CurrentUser. Parses the Bearer token, verifies it
 * against JWT_ACCESS_SECRET, and returns the user or throws 401.
 */
export async function getAuthUser(req: Request): Promise<AuthenticatedUser> {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;

  if (!token) {
    throw new UnauthorizedError();
  }

  try {
    const claims = await verifyAccessToken(token);

    if (!claims.sub) {
      throw new Error("missing sub");
    }

    return { userId: claims.sub, email: claims.email };
  } catch {
    throw new UnauthorizedError();
  }
}
