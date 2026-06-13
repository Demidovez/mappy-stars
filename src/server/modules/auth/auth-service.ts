import { ID, Query } from "node-appwrite";

import { createEphemeralAccount, getServerUsers } from "@/server/appwrite/client";
import { type UserRow } from "@/server/db/types";
import { ConflictError, UnauthorizedError } from "@/server/http/errors";
import { sendWelcomeEmail } from "@/server/modules/notifications/notifications-service";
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
  const list = await getServerUsers().list({
    queries: [Query.equal("email", email)],
    total: false,
  });

  const authUser = list.users[0];

  if (!authUser) {
    throw new UnauthorizedError("Invalid email or password");
  }

  return authUser.$id;
}

async function createAccessTokenForCredentials(email: string, password: string, userId?: string): Promise<string> {
  const account = createEphemeralAccount();

  await account.createEmailPasswordSession({ email, password });

  const resolvedUserId = userId ?? (await resolveAuthUserId(email));
  const jwt = await getServerUsers().createJWT(resolvedUserId);

  return jwt.jwt;
}

export async function register(dto: RegisterInput) {
  const existing = await usersService.findByEmail(dto.email);

  if (existing) {
    throw new ConflictError("User with this email already exists");
  }

  const userId = ID.unique();

  try {
    await getServerUsers().create({
      userId,
      email: dto.email,
      password: dto.password,
      name: dto.displayName ?? undefined,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Registration failed";

    throw new UnauthorizedError(message);
  }

  const user = await usersService.ensureUser({
    id: userId,
    email: dto.email,
    displayName: dto.displayName,
  });

  await sendWelcomeEmail(user.email, user.displayName);

  const accessToken = await createAccessTokenForCredentials(dto.email, dto.password, userId);

  return { accessToken, user: serializeUser(user) };
}

export async function login(dto: LoginInput) {
  let accessToken: string;

  try {
    accessToken = await createAccessTokenForCredentials(dto.email, dto.password);
  } catch {
    throw new UnauthorizedError("Invalid email or password");
  }

  const authUserId = await resolveAuthUserId(dto.email);

  const user = await usersService.ensureUser({
    id: authUserId,
    email: dto.email,
  });

  return { accessToken, user: serializeUser(user) };
}

export async function getProfile(input: { email: string; userId: string; displayName?: string }) {
  const user = await usersService.ensureUser({
    id: input.userId,
    email: input.email,
    displayName: input.displayName,
  });

  return serializeUser(user);
}
