import { ID, Query } from "node-appwrite";

import {
  getPublicAccount,
  getServerAccount,
  getServerAccountWithSession,
  getServerUsers,
} from "@/server/appwrite/client";
import { type UserRow } from "@/server/db/types";
import { type AuthenticatedUser, verifyAuthSession, verifyAuthToken } from "@/server/http/auth";
import { AUTH_SESSION_MIN_AGE_SECONDS } from "@/server/http/auth-cookie";
import { BadRequestError, ConflictError, ForbiddenError, UnauthorizedError } from "@/server/http/errors";
import { normalizeEmail } from "@/server/modules/users/normalize-email";
import * as usersService from "@/server/modules/users/users-service";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import { getEmailVerificationRedirectUrl } from "./verification-url";

import type { LoginInput, RegisterInput } from "./schemas";

const ACCESS_TOKEN_DURATION_SECONDS = 3600;

export interface AuthSessionPack {
  accessToken: string;
  sessionExpiresAt: string;
  sessionSecret: string;
  userId: string;
}

export interface RegisterPendingResponse {
  email: string;
  pendingVerification: true;
  verificationEmailSent: boolean;
}

export function serializeUser(user: UserRow, emailVerified: boolean) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    avatarColor: user.avatarColor,
    subscriptionTier: user.subscriptionTier,
    credits: user.credits,
    promoCodeActivatedAt: user.promoCodeActivatedAt,
    createdAt: user.createdAt,
    emailVerified,
  };
}

async function findAppwriteUserByEmail(email: string) {
  const list = await getServerUsers().list({
    queries: [Query.equal("email", normalizeEmail(email)), Query.limit(1)],
    total: false,
  });

  return list.users[0] ?? null;
}

async function resolveAuthUserId(email: string): Promise<string> {
  const authUser = await findAppwriteUserByEmail(email);

  if (!authUser) {
    throw new UnauthorizedError(API_ERROR.AUTH_INVALID_CREDENTIALS);
  }

  return authUser.$id;
}

function assertSessionDuration(sessionExpiresAt: string): void {
  const secondsUntilExpire = Math.floor((Date.parse(sessionExpiresAt) - Date.now()) / 1000);

  if (secondsUntilExpire < AUTH_SESSION_MIN_AGE_SECONDS) {
    throw new BadRequestError(API_ERROR.BAD_REQUEST, {
      detail: `Appwrite session length is shorter than ${AUTH_SESSION_MIN_AGE_SECONDS} seconds. Increase Session Length in Appwrite Auth settings.`,
    });
  }
}

async function mintAccessToken(userId: string, sessionId: string): Promise<string> {
  const jwt = await getServerUsers().createJWT({
    userId,
    sessionId,
    duration: ACCESS_TOKEN_DURATION_SECONDS,
  });

  return jwt.jwt;
}

async function establishSessionForCredentials(
  email: string,
  password: string,
  userId?: string,
): Promise<AuthSessionPack> {
  const normalizedEmail = normalizeEmail(email);
  const account = getServerAccount();

  const session = await account.createEmailPasswordSession({
    email: normalizedEmail,
    password,
  });

  assertSessionDuration(session.expire);

  const resolvedUserId = userId ?? (await resolveAuthUserId(normalizedEmail));

  return {
    accessToken: await mintAccessToken(resolvedUserId, session.$id),
    sessionSecret: session.secret,
    sessionExpiresAt: session.expire,
    userId: resolvedUserId,
  };
}

async function readEmailVerified(sessionSecret: string): Promise<boolean> {
  const account = await getServerAccountWithSession(sessionSecret).get();

  return account.emailVerification;
}

function mapVerificationError(error: unknown): never {
  const message = error instanceof Error ? error.message.toLowerCase() : "";

  if (message.includes("invalid") || message.includes("expired") || message.includes("verification")) {
    throw new BadRequestError(API_ERROR.AUTH_VERIFICATION_INVALID);
  }

  throw new BadRequestError(API_ERROR.AUTH_VERIFICATION_FAILED, {
    detail: error instanceof Error ? error.message : undefined,
  });
}

async function createVerificationEmail(sessionSecret: string): Promise<void> {
  await getServerAccountWithSession(sessionSecret).createVerification({
    url: getEmailVerificationRedirectUrl(),
  });
}

export async function trySendVerificationEmail(sessionSecret: string): Promise<boolean> {
  try {
    await createVerificationEmail(sessionSecret);

    return true;
  } catch {
    return false;
  }
}

export async function sendVerificationEmail(sessionSecret: string): Promise<void> {
  try {
    await createVerificationEmail(sessionSecret);
  } catch (error) {
    mapVerificationError(error);
  }
}

async function sendVerificationWithEphemeralSession(
  email: string,
  password: string,
  userId?: string,
): Promise<boolean> {
  const sessionPack = await establishSessionForCredentials(email, password, userId);
  const sent = await trySendVerificationEmail(sessionPack.sessionSecret);

  await logout(sessionPack.sessionSecret);

  return sent;
}

async function finalizeVerifiedUser(
  userId: string,
): Promise<AuthSessionPack & { user: ReturnType<typeof serializeUser> }> {
  const appwriteUser = await getServerUsers().get({ userId });

  if (!appwriteUser.email) {
    throw new BadRequestError(API_ERROR.AUTH_REGISTRATION_FAILED);
  }

  const user = await usersService.ensureUser({
    id: userId,
    email: normalizeEmail(appwriteUser.email),
    displayName: appwriteUser.name || undefined,
  });

  const session = await getServerUsers().createSession({ userId });

  assertSessionDuration(session.expire);

  return {
    accessToken: await mintAccessToken(userId, session.$id),
    sessionSecret: session.secret,
    sessionExpiresAt: session.expire,
    userId,
    user: serializeUser(user, true),
  };
}

export async function confirmEmailVerification(input: {
  secret: string;
  userId: string;
}): Promise<AuthSessionPack & { emailVerified: true; user: ReturnType<typeof serializeUser> }> {
  try {
    await getPublicAccount().updateVerification({
      userId: input.userId,
      secret: input.secret,
    });
  } catch (error) {
    mapVerificationError(error);
  }

  const sessionPack = await finalizeVerifiedUser(input.userId);

  return {
    ...sessionPack,
    emailVerified: true,
  };
}

async function tryExtendAppwriteSession(
  sessionSecret: string,
): Promise<undefined | { expiresAt: string; secret: string }> {
  try {
    const session = await getServerAccountWithSession(sessionSecret).updateSession({
      sessionId: "current",
    });

    assertSessionDuration(session.expire);

    return { expiresAt: session.expire, secret: session.secret || sessionSecret };
  } catch {
    return undefined;
  }
}

async function resolveAuthUser(input: {
  accessToken?: null | string;
  sessionSecret?: null | string;
}): Promise<{ authUser: AuthenticatedUser; session?: { expiresAt: string; secret: string } }> {
  let authUserFromToken: AuthenticatedUser | null = null;

  if (input.accessToken) {
    try {
      authUserFromToken = await verifyAuthToken(input.accessToken);
    } catch {
      /* fall back to the long-lived Appwrite session cookie */
    }
  }

  let authUserFromSession: AuthenticatedUser | null = null;
  let session: undefined | { expiresAt: string; secret: string };

  if (input.sessionSecret) {
    try {
      authUserFromSession = await verifyAuthSession(input.sessionSecret);
      session = await tryExtendAppwriteSession(input.sessionSecret);
    } catch {
      /* keep JWT auth when the Appwrite session cookie is stale */
    }
  }

  if (authUserFromToken && authUserFromSession && authUserFromToken.userId !== authUserFromSession.userId) {
    throw new UnauthorizedError();
  }

  const authUser = authUserFromToken ?? authUserFromSession;

  if (!authUser) {
    throw new UnauthorizedError();
  }

  if (!authUser.emailVerified) {
    throw new ForbiddenError(API_ERROR.AUTH_EMAIL_NOT_VERIFIED);
  }

  return { authUser, session };
}

export async function register(dto: RegisterInput): Promise<RegisterPendingResponse> {
  const email = normalizeEmail(dto.email);

  if (await usersService.findByEmail(email)) {
    throw new ConflictError(API_ERROR.AUTH_EMAIL_EXISTS);
  }

  const existingAuthUser = await findAppwriteUserByEmail(email);

  if (existingAuthUser?.emailVerification) {
    throw new ConflictError(API_ERROR.AUTH_EMAIL_EXISTS);
  }

  let userId = existingAuthUser?.$id;

  if (!userId) {
    userId = ID.unique();

    try {
      await getServerUsers().create({
        userId,
        email,
        password: dto.password,
        name: dto.displayName ?? undefined,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Registration failed";

      if (message.toLowerCase().includes("already exists")) {
        throw new ConflictError(API_ERROR.AUTH_EMAIL_EXISTS);
      }

      throw new BadRequestError(API_ERROR.AUTH_REGISTRATION_FAILED, { detail: message });
    }
  } else {
    await getServerUsers().updatePassword({ userId, password: dto.password });

    if (dto.displayName) {
      await getServerUsers().updateName({ userId, name: dto.displayName });
    }
  }

  const verificationEmailSent = await sendVerificationWithEphemeralSession(email, dto.password, userId);

  return {
    pendingVerification: true,
    email,
    verificationEmailSent,
  };
}

export async function resendVerificationEmail(dto: LoginInput): Promise<void> {
  const email = normalizeEmail(dto.email);
  const authUser = await findAppwriteUserByEmail(email);

  if (!authUser) {
    throw new UnauthorizedError(API_ERROR.AUTH_INVALID_CREDENTIALS);
  }

  if (authUser.emailVerification) {
    throw new BadRequestError(API_ERROR.BAD_REQUEST);
  }

  try {
    const sent = await sendVerificationWithEphemeralSession(email, dto.password, authUser.$id);

    if (!sent) {
      throw new BadRequestError(API_ERROR.AUTH_VERIFICATION_FAILED);
    }
  } catch (error) {
    if (error instanceof BadRequestError || error instanceof ForbiddenError) {
      throw error;
    }

    throw new UnauthorizedError(API_ERROR.AUTH_INVALID_CREDENTIALS);
  }
}

export async function login(dto: LoginInput) {
  const email = normalizeEmail(dto.email);

  let sessionPack: AuthSessionPack;

  try {
    sessionPack = await establishSessionForCredentials(email, dto.password);
  } catch (error) {
    if (error instanceof BadRequestError) {
      throw error;
    }

    throw new UnauthorizedError(API_ERROR.AUTH_INVALID_CREDENTIALS);
  }

  const emailVerified = await readEmailVerified(sessionPack.sessionSecret);

  if (!emailVerified) {
    await trySendVerificationEmail(sessionPack.sessionSecret);
    await logout(sessionPack.sessionSecret);

    throw new ForbiddenError(API_ERROR.AUTH_EMAIL_NOT_VERIFIED);
  }

  const user = await usersService.ensureUser({
    id: sessionPack.userId,
    email,
    displayName: undefined,
  });

  return {
    ...sessionPack,
    user: serializeUser(user, true),
  };
}

export async function getProfile(authUser: AuthenticatedUser) {
  if (!authUser.emailVerified) {
    throw new ForbiddenError(API_ERROR.AUTH_EMAIL_NOT_VERIFIED);
  }

  const user = await usersService.ensureUser({
    id: authUser.userId,
    email: normalizeEmail(authUser.email),
    displayName: authUser.displayName,
  });

  return serializeUser(user, true);
}

export async function refreshSession(input: { accessToken?: null | string; sessionSecret?: null | string }) {
  const resolved = await resolveAuthUser(input);
  const accessToken = await mintAccessToken(resolved.authUser.userId, "recent");

  return {
    accessToken,
    sessionExpiresAt: resolved.session?.expiresAt,
    sessionSecret: resolved.session?.secret,
    user: await getProfile(resolved.authUser),
  };
}

export async function logout(sessionSecret: null | string): Promise<void> {
  if (!sessionSecret) {
    return;
  }

  const account = getServerAccountWithSession(sessionSecret);

  await account.deleteSession({ sessionId: "current" }).catch(() => undefined);
}
