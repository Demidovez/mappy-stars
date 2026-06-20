import { ID, Query } from "node-appwrite";

import { getServerAccount, getServerAccountWithSession, getServerUsers } from "@/server/appwrite/client";
import { type UserRow } from "@/server/db/types";
import { type AuthenticatedUser, verifyAuthSession, verifyAuthToken } from "@/server/http/auth";
import { AUTH_SESSION_MIN_AGE_SECONDS } from "@/server/http/auth-cookie";
import { BadRequestError, ConflictError, UnauthorizedError } from "@/server/http/errors";
import { sendWelcomeEmail } from "@/server/modules/notifications/notifications-service";
import { normalizeEmail } from "@/server/modules/users/normalize-email";
import * as usersService from "@/server/modules/users/users-service";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";

import type { LoginInput, RegisterInput } from "./schemas";

const ACCESS_TOKEN_DURATION_SECONDS = 3600;

export interface AuthSessionPack {
  accessToken: string;
  sessionExpiresAt: string;
  sessionSecret: string;
  userId: string;
}

export function serializeUser(user: UserRow) {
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
  };
}

async function resolveAuthUserId(email: string): Promise<string> {
  const normalizedEmail = normalizeEmail(email);

  const list = await getServerUsers().list({
    queries: [Query.equal("email", normalizedEmail)],
    total: false,
  });

  const authUser = list.users[0];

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

  return { authUser, session };
}

export async function register(dto: RegisterInput) {
  const email = normalizeEmail(dto.email);
  const existing = await usersService.findByEmail(email);

  if (existing) {
    throw new ConflictError(API_ERROR.AUTH_EMAIL_EXISTS);
  }

  const userId = ID.unique();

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

  const user = await usersService.ensureUser({
    id: userId,
    email,
    displayName: dto.displayName,
  });

  await sendWelcomeEmail(user.email, user.displayName);

  const sessionPack = await establishSessionForCredentials(email, dto.password, userId);

  return { ...sessionPack, user: serializeUser(user) };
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

  const user = await usersService.ensureUser({
    id: sessionPack.userId,
    email,
    displayName: undefined,
  });

  return { ...sessionPack, user: serializeUser(user) };
}

export async function getProfile(input: { email: string; userId: string; displayName?: string }) {
  const user = await usersService.ensureUser({
    id: input.userId,
    email: normalizeEmail(input.email),
    displayName: input.displayName,
  });

  return serializeUser(user);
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
