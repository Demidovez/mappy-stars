import { ID, OAuthProvider, Query } from "node-appwrite";

import {
  getPublicAccount,
  getServerAccount,
  getServerAccountWithSession,
  getServerUsers,
} from "@/server/appwrite/client";
import { type UserRow } from "@/server/db/types";
import { type AuthenticatedUser, verifyAuthSession, verifyAuthToken } from "@/server/http/auth";
import { AUTH_SESSION_MIN_AGE_SECONDS } from "@/server/http/auth-cookie";
import { BadRequestError, UnauthorizedError } from "@/server/http/errors";
import { normalizeEmail } from "@/server/modules/users/normalize-email";
import * as usersService from "@/server/modules/users/users-service";
import { API_ERROR } from "@/shared/lib/error-codes";
import { derivePersonNameFromEmail } from "@/shared/lib/person-name";
import { getSiteUrl } from "@/shared/lib/site-metadata";
import { formatPersonName, normalizeComparableDisplayName } from "@/shared/lib/user-avatar";

import { resolveGoogleAvatarUrlForUser } from "./google-avatar";
import { buildOAuthFailureRedirect, buildOAuthSuccessRedirect, sanitizeOAuthReturnTo } from "./oauth-redirect";
import { assertSessionSecret } from "./session-guards";

import type { OtpSendInput, OtpVerifyInput, ProfileNameInput } from "./schemas";

const ACCESS_TOKEN_DURATION_SECONDS = 3600;
const GOOGLE_OAUTH_SCOPES = ["openid", "email", "profile"];

export interface AuthSessionPack {
  accessToken: string;
  sessionExpiresAt: string;
  sessionSecret: string;
  userId: string;
}

export interface OtpSendResponse {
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

export interface GoogleOAuthCompleteInput {
  intent: "login" | "register";
  secret: string;
  userId: string;
  displayName?: string;
}

interface AppwriteSession {
  $id: string;
  expire: string;
  secret?: string;
}

interface EstablishSessionInput {
  intent: "login" | "register";
  session: AppwriteSession;
  userId: string;
  avatarUrl?: string;
  firstName?: string;
  lastName?: string;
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

function mapOAuthCompleteError(error: unknown): never {
  const message = error instanceof Error ? error.message.toLowerCase() : "";

  console.warn("[auth] oauth complete failed:", error instanceof Error ? error.message : error);

  if (message.includes("invalid") || message.includes("expired") || message.includes("token")) {
    throw new UnauthorizedError(API_ERROR.AUTH_UNAUTHORIZED);
  }

  throw new UnauthorizedError(API_ERROR.AUTH_UNAUTHORIZED);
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

function displayNameFromEmailFallback(email: string): string | undefined {
  const derived = derivePersonNameFromEmail(email);

  return derived ? formatPersonName(derived.firstName, derived.lastName) : undefined;
}

type ResolveSessionIdentityContext = {
  appwriteUserName: string;
  email: string;
  existingUser: null | UserRow;
  userId: string;
  googleDisplayName?: string;
  providedDisplayName?: string;
};

type ResolvedSessionIdentity = {
  displayName: string | undefined;
  authOutcome?: AuthOutcome;
};

async function resolveRegisterSessionIdentity(
  context: ResolveSessionIdentityContext,
): Promise<ResolvedSessionIdentity> {
  const resolvedDisplayName =
    context.providedDisplayName ?? context.googleDisplayName ?? displayNameFromEmailFallback(context.email);

  if (!resolvedDisplayName) {
    throw new BadRequestError(API_ERROR.BAD_REQUEST, { detail: "First and last name are required" });
  }

  const previousDisplayName =
    trimOrUndefined(context.existingUser?.displayName) ??
    context.googleDisplayName ??
    trimOrUndefined(context.appwriteUserName);

  let authOutcome: AuthOutcome | undefined;

  if (context.existingUser !== null) {
    const nameUpdated =
      normalizeComparableDisplayName(previousDisplayName) !== normalizeComparableDisplayName(resolvedDisplayName);

    authOutcome = {
      existingAccount: true,
      nameUpdated,
    };
  }

  await syncAppwriteDisplayName(context.userId, context.appwriteUserName, resolvedDisplayName);

  return { authOutcome, displayName: resolvedDisplayName };
}

async function applyEmailFallbackDisplayName(context: ResolveSessionIdentityContext): Promise<ResolvedSessionIdentity> {
  const displayName = displayNameFromEmailFallback(context.email);

  if (displayName) {
    await syncAppwriteDisplayName(context.userId, context.appwriteUserName, displayName);
  }

  return { authOutcome: { needsProfileName: true }, displayName };
}

async function resolveLoginSessionIdentity(context: ResolveSessionIdentityContext): Promise<ResolvedSessionIdentity> {
  if (context.existingUser) {
    const existingDisplayName =
      trimOrUndefined(context.existingUser.displayName) ??
      context.googleDisplayName ??
      trimOrUndefined(context.appwriteUserName);

    if (existingDisplayName) {
      return { displayName: existingDisplayName };
    }

    return applyEmailFallbackDisplayName(context);
  }

  if (context.googleDisplayName) {
    await syncAppwriteDisplayName(context.userId, context.appwriteUserName, context.googleDisplayName);

    return { displayName: context.googleDisplayName };
  }

  return applyEmailFallbackDisplayName(context);
}

async function establishSession(input: EstablishSessionInput): Promise<AuthSessionPackWithOutcome> {
  const { secret: sessionSecret } = input.session;

  assertSessionSecret(sessionSecret);
  assertSessionDuration(input.session.expire);

  const appwriteUser = await getServerUsers().get({ userId: input.userId });

  if (!appwriteUser.email) {
    throw new BadRequestError(API_ERROR.BAD_REQUEST);
  }

  const email = normalizeEmail(appwriteUser.email);
  const existingUser = await usersService.findById(input.userId);

  const identityContext: ResolveSessionIdentityContext = {
    appwriteUserName: appwriteUser.name,
    email,
    existingUser,
    googleDisplayName: trimOrUndefined(appwriteUser.name),
    providedDisplayName: formatPersonName(input.firstName, input.lastName),
    userId: input.userId,
  };

  const { authOutcome, displayName: resolvedDisplayName } =
    input.intent === "register"
      ? await resolveRegisterSessionIdentity(identityContext)
      : await resolveLoginSessionIdentity(identityContext);

  const user = await usersService.ensureUser({
    avatarUrl: input.avatarUrl,
    displayName: resolvedDisplayName,
    email,
    id: input.userId,
  });

  return {
    accessToken: await mintAccessToken(input.userId, input.session.$id),
    authOutcome,
    sessionExpiresAt: input.session.expire,
    sessionSecret,
    userId: input.userId,
    user: serializeUser(user, true),
  };
}

async function establishSessionFromOtp(dto: OtpVerifyInput): Promise<AuthSessionPackWithOutcome> {
  let session;

  try {
    session = await getServerAccount().createSession({
      secret: dto.otp,
      userId: dto.userId,
    });
  } catch (error) {
    mapOtpVerifyError(error);
  }

  return establishSession({
    firstName: dto.firstName,
    intent: dto.intent,
    lastName: dto.lastName,
    session,
    userId: dto.userId,
  });
}

export async function startGoogleOAuth(nonce: string): Promise<string> {
  const callbackUrl = `${getSiteUrl()}/api/auth/oauth/callback`;
  // Appwrite appends `userId` and `secret`; the `state` nonce survives and is
  // verified against the signed state cookie on the callback (anti-login-CSRF).
  const successUrl = `${callbackUrl}?state=${encodeURIComponent(nonce)}`;

  return getServerAccount().createOAuth2Token({
    failure: `${callbackUrl}?error=oauth_failed`,
    provider: OAuthProvider.Google,
    scopes: GOOGLE_OAUTH_SCOPES,
    success: successUrl,
  });
}

export async function completeGoogleOAuth(input: GoogleOAuthCompleteInput): Promise<AuthSessionPackWithOutcome> {
  let session;

  try {
    session = await getServerAccount().createSession({
      secret: input.secret,
      userId: input.userId,
    });
  } catch (error) {
    mapOAuthCompleteError(error);
  }

  const avatarUrl = await resolveGoogleAvatarUrlForUser(input.userId, session);
  const [firstName, lastName] = splitDisplayName(input.displayName);

  return establishSession({
    avatarUrl,
    firstName,
    intent: input.intent,
    lastName,
    session,
    userId: input.userId,
  });
}

export function resolveGoogleOAuthRedirect(
  returnTo: string,
  pack: AuthSessionPackWithOutcome,
  pendingAction?: string,
): string {
  return buildOAuthSuccessRedirect(returnTo, pack.authOutcome, pendingAction);
}

export function resolveGoogleOAuthFailureRedirect(returnTo: string, authError: string): string {
  return buildOAuthFailureRedirect(returnTo, authError);
}

export function sanitizeGoogleOAuthReturnTo(returnTo?: string): string {
  return sanitizeOAuthReturnTo(returnTo);
}

function splitDisplayName(displayName?: string): [string | undefined, string | undefined] {
  const normalized = trimOrUndefined(displayName);

  if (!normalized) {
    return [undefined, undefined];
  }

  const parts = normalized.split(/\s+/);

  if (parts.length === 1) {
    return [parts[0], undefined];
  }

  return [parts[0], parts.slice(1).join(" ")];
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

  // Constant response regardless of whether the account already existed — the
  // send path must not be an account-enumeration oracle (M6). The client only
  // needs the (opaque) userId to complete verification; `existingAccount` is
  // derived server-side at verify time from the authenticated identity.
  return {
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
  let user = await usersService.ensureUser({
    displayName: authUser.displayName,
    email: normalizeEmail(authUser.email),
    id: authUser.userId,
  });

  if (!user.avatarUrl) {
    const avatarUrl = await resolveGoogleAvatarUrlForUser(authUser.userId);

    if (avatarUrl) {
      user = await usersService.ensureUser({
        email: normalizeEmail(authUser.email),
        id: authUser.userId,
        avatarUrl,
      });
    }
  }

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
