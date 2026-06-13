import { ID, Query } from "node-appwrite";

import { createEphemeralAccount, getServerUsers } from "@/server/appwrite/client";
import { type UserRow } from "@/server/db/types";
import { verifyAuthToken } from "@/server/http/auth";
import { BadRequestError, ConflictError, UnauthorizedError } from "@/server/http/errors";
import { sendWelcomeEmail } from "@/server/modules/notifications/notifications-service";
import { normalizeEmail } from "@/server/modules/users/normalize-email";
import * as usersService from "@/server/modules/users/users-service";

import type { LoginInput, RegisterInput } from "./schemas";

export function serializeUser(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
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
    throw new UnauthorizedError("Invalid email or password");
  }

  return authUser.$id;
}

async function createAccessTokenForCredentials(
  email: string,
  password: string,
  userId?: string,
): Promise<{ accessToken: string; userId: string }> {
  const normalizedEmail = normalizeEmail(email);
  const account = createEphemeralAccount();

  const session = await account.createEmailPasswordSession({
    email: normalizedEmail,
    password,
  });

  const resolvedUserId = userId ?? (await resolveAuthUserId(normalizedEmail));
  const jwt = await getServerUsers().createJWT(resolvedUserId);

  await account.deleteSession({ sessionId: session.$id }).catch(() => undefined);

  return { accessToken: jwt.jwt, userId: resolvedUserId };
}

export async function register(dto: RegisterInput) {
  const email = normalizeEmail(dto.email);
  const existing = await usersService.findByEmail(email);

  if (existing) {
    throw new ConflictError("User with this email already exists");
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
      throw new ConflictError("User with this email already exists");
    }

    throw new BadRequestError(message);
  }

  const user = await usersService.ensureUser({
    id: userId,
    email,
    displayName: dto.displayName,
  });

  await sendWelcomeEmail(user.email, user.displayName);

  const { accessToken } = await createAccessTokenForCredentials(email, dto.password, userId);

  return { accessToken, user: serializeUser(user) };
}

export async function login(dto: LoginInput) {
  const email = normalizeEmail(dto.email);

  let authResult: { accessToken: string; userId: string };

  try {
    authResult = await createAccessTokenForCredentials(email, dto.password);
  } catch {
    throw new UnauthorizedError("Invalid email or password");
  }

  const user = await usersService.ensureUser({
    id: authResult.userId,
    email,
    displayName: undefined,
  });

  return { accessToken: authResult.accessToken, user: serializeUser(user) };
}

export async function getProfile(input: { email: string; userId: string; displayName?: string }) {
  const user = await usersService.ensureUser({
    id: input.userId,
    email: normalizeEmail(input.email),
    displayName: input.displayName,
  });

  return serializeUser(user);
}

export async function refreshSession(token: string) {
  const authUser = await verifyAuthToken(token);
  const jwt = await getServerUsers().createJWT(authUser.userId);

  return {
    accessToken: jwt.jwt,
    user: await getProfile(authUser),
  };
}
