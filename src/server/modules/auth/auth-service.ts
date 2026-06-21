import { ID, Query } from "node-appwrite";

import { getPublicAccount, getServerAccountWithSession, getServerUsers } from "@/server/appwrite/client";
import { type UserRow } from "@/server/db/types";
import { type AuthenticatedUser, verifyAuthSession, verifyAuthToken } from "@/server/http/auth";
import { AUTH_SESSION_MIN_AGE_SECONDS } from "@/server/http/auth-cookie";
import { BadRequestError, UnauthorizedError } from "@/server/http/errors";
import { normalizeEmail } from "@/server/modules/users/normalize-email";
import * as usersService from "@/server/modules/users/users-service";
import { API_ERROR } from "@/shared/lib/i18n/error-codes";
import { formatPersonName, normalizeComparableDisplayName } from "@/shared/lib/user-avatar";

import type { OtpSendInput, OtpVerifyInput, ProfileNameInput } from "./schemas";

const ACCESS_TOKEN_DURATION_SECONDS = 3600;

export interface AuthSessionPack {
  accessToken: string;
  sessionExpiresAt: string;
  sessionSecret: string;
  userId: string;
}

export interface OtpSendResponse {
  accountExists: boolean;
  email: string;
  otpSent: true;
  userId: string;
}

export interface AuthOutcome {
  existingAccount?: boolean;
  nameUpdated?: boolean;
  needsProfileName?: boolean;
}

export interface AuthSessionPackWithOutcome extends AuthSessionPack {
  user: ReturnType<typeof serializeUser>;
  authOutcome?: AuthOutcome;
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

async function resolveOtpSendUserId(
  email: string,
  existingUserId: null | string,
  requestedUserId?: string,
): Promise<string> {
  if (existingUserId) {
    return existingUserId;
  }

  const normalizedRequestedUserId = trimOrUndefined(requestedUserId);

  if (!normalizedRequestedUserId) {
    return ID.unique();
  }

  try {
    const userById = await getServerUsers().get({ userId: normalizedRequestedUserId });
    const userEmail = userById.email ? normalizeEmail(userById.email) : null;

    if (userEmail && userEmail !== email) {
      return ID.unique();
    }

    return normalizedRequestedUserId;
  } catch {
    return normalizedRequestedUserId;
  }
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

function mapOtpSendError(error: unknown): never {
  const message = error instanceof Error ? error.message.toLowerCase() : "";

  if (message.includes("smtp") || message.includes("mail") || message.includes("email")) {
    throw new BadRequestError(API_ERROR.AUTH_OTP_SEND_FAILED);
  }

  throw new BadRequestError(API_ERROR.AUTH_OTP_SEND_FAILED, {
    detail: error instanceof Error ? error.message : undefined,
  });
}

function mapOtpVerifyError(error: unknown): never {
  const message = error instanceof Error ? error.message.toLowerCase() : "";

  console.warn("[auth] otp verify failed:", error instanceof Error ? error.message : error);

  if (
    message.includes("invalid") ||
    message.includes("expired") ||
    message.includes("token") ||
    message.includes("otp")
  ) {
    throw new UnauthorizedError(API_ERROR.AUTH_OTP_INVALID);
  }

  throw new UnauthorizedError(API_ERROR.AUTH_OTP_INVALID);
}

function trimOrUndefined(value: null | string | undefined): string | undefined {
  const trimmed = value?.trim();

  return trimmed || undefined;
}

async function syncAppwriteDisplayName(userId: string, appwriteName: string, displayName: string): Promise<void> {
  if (normalizeComparableDisplayName(appwriteName) === normalizeComparableDisplayName(displayName)) {
    return;
  }

  await getServerUsers().updateName({ name: displayName, userId });
}

async function establishSessionFromOtp(dto: OtpVerifyInput): Promise<AuthSessionPackWithOutcome> {
  let session;

  try {
    session = await getPublicAccount().createSession({
      secret: dto.otp,
      userId: dto.userId,
    });
  } catch (error) {
    mapOtpVerifyError(error);
  }

  assertSessionDuration(session.expire);

  const appwriteUser = await getServerUsers().get({ userId: dto.userId });

  if (!appwriteUser.email) {
    throw new BadRequestError(API_ERROR.BAD_REQUEST);
  }

  const email = normalizeEmail(appwriteUser.email);
  const existingUser = await usersService.findById(dto.userId);
  const providedDisplayName = formatPersonName(dto.firstName, dto.lastName);

  let resolvedDisplayName: string | undefined;
  let authOutcome: AuthOutcome | undefined;

  if (dto.intent === "register") {
    if (!providedDisplayName) {
      throw new BadRequestError(API_ERROR.BAD_REQUEST, { detail: "First and last name are required" });
    }

    resolvedDisplayName = providedDisplayName;

    const previousDisplayName =
      trimOrUndefined(existingUser?.displayName) ?? trimOrUndefined(appwriteUser.name) ?? undefined;

    // Appwrite creates a user on the first OTP send; treat "existing account" only after our DB row exists.
    const accountAlreadyExisted = existingUser !== null;

    if (accountAlreadyExisted) {
      const nameUpdated =
        normalizeComparableDisplayName(previousDisplayName) !== normalizeComparableDisplayName(resolvedDisplayName);

      authOutcome = {
        existingAccount: true,
        nameUpdated,
      };
    }

    await syncAppwriteDisplayName(dto.userId, appwriteUser.name, resolvedDisplayName);
  } else {
    if (existingUser) {
      resolvedDisplayName =
        trimOrUndefined(existingUser.displayName) ?? trimOrUndefined(appwriteUser.name) ?? undefined;
    } else {
      resolvedDisplayName = undefined;
      authOutcome = { needsProfileName: true };
    }
  }

  const user = await usersService.ensureUser({
    displayName: resolvedDisplayName,
    email,
    id: dto.userId,
  });

  return {
    accessToken: await mintAccessToken(dto.userId, session.$id),
    authOutcome,
    sessionExpiresAt: session.expire,
    sessionSecret: session.secret,
    userId: dto.userId,
    user: serializeUser(user, true),
  };
}

export async function sendOtp(dto: OtpSendInput): Promise<OtpSendResponse> {
  const email = normalizeEmail(dto.email);
  const existing = await findAppwriteUserByEmail(email);
  const userId = await resolveOtpSendUserId(email, existing?.$id ?? null, dto.userId);

  try {
    await getPublicAccount().createEmailToken({
      email,
      userId,
    });
  } catch (error) {
    mapOtpSendError(error);
  }

  return {
    accountExists: existing !== null,
    email,
    otpSent: true,
    userId,
  };
}

export async function verifyOtp(dto: OtpVerifyInput) {
  return establishSessionFromOtp(dto);
}

export async function updateProfileName(userId: string, dto: ProfileNameInput) {
  const displayName = formatPersonName(dto.firstName, dto.lastName);

  if (!displayName) {
    throw new BadRequestError(API_ERROR.BAD_REQUEST, { detail: "First and last name are required" });
  }

  const appwriteUser = await getServerUsers().get({ userId });

  await syncAppwriteDisplayName(userId, appwriteUser.name, displayName);

  const user = await usersService.updateDisplayName(userId, displayName);

  return serializeUser(user, true);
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

export async function getProfile(authUser: AuthenticatedUser) {
  const user = await usersService.ensureUser({
    displayName: authUser.displayName,
    email: normalizeEmail(authUser.email),
    id: authUser.userId,
  });

  return serializeUser(user, authUser.emailVerified);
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
