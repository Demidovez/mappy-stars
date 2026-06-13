import { type UserRow } from "@/server/db/schema";
import { ConflictError, UnauthorizedError } from "@/server/http/errors";
import { sendWelcomeEmail } from "@/server/modules/notifications/notifications-service";
import * as usersService from "@/server/modules/users/users-service";
import { getSupabaseAuthClient } from "@/server/supabase/client";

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

export async function register(dto: RegisterInput) {
  const existing = await usersService.findByEmail(dto.email);

  if (existing) {
    throw new ConflictError("User with this email already exists");
  }

  const { data, error } = await getSupabaseAuthClient().auth.signUp({
    email: dto.email,
    password: dto.password,
    options: {
      data: {
        display_name: dto.displayName ?? null,
      },
    },
  });

  if (error) {
    throw new UnauthorizedError(error.message);
  }

  if (!data.user || !data.session) {
    throw new UnauthorizedError("Email confirmation is required before sign in");
  }

  const user = await usersService.ensureUser({
    id: data.user.id,
    email: data.user.email ?? dto.email,
    displayName: dto.displayName,
  });

  await sendWelcomeEmail(user.email, user.displayName);

  return { accessToken: data.session.access_token, user: serializeUser(user) };
}

export async function login(dto: LoginInput) {
  const { data, error } = await getSupabaseAuthClient().auth.signInWithPassword({
    email: dto.email,
    password: dto.password,
  });

  if (error) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const displayName = data.user.user_metadata.display_name;

  const user = await usersService.ensureUser({
    id: data.user.id,
    email: data.user.email ?? dto.email,
    displayName: typeof displayName === "string" ? displayName : undefined,
  });

  return { accessToken: data.session.access_token, user: serializeUser(user) };
}

export async function getProfile(input: { email: string; userId: string; displayName?: string }) {
  const user = await usersService.ensureUser({
    id: input.userId,
    email: input.email,
    displayName: input.displayName,
  });

  return serializeUser(user);
}
