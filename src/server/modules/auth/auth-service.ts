import { randomUUID } from "node:crypto";

import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";

import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "@/server/auth/tokens";
import { db } from "@/server/db";
import { refreshTokens, type UserRow } from "@/server/db/schema";
import { ConflictError, UnauthorizedError } from "@/server/http/errors";
import { sendWelcomeEmail } from "@/server/modules/notifications/notifications-service";
import * as usersService from "@/server/modules/users/users-service";

import type { LoginInput, RegisterInput } from "./schemas";

const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function serializeUser(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    subscriptionTier: user.subscriptionTier,
    promoCodeActivatedAt: user.promoCodeActivatedAt,
    createdAt: user.createdAt,
  };
}

async function buildAuthResponse(user: UserRow) {
  const accessToken = await signAccessToken({
    sub: user.id,
    email: user.email,
  });

  const jti = randomUUID();
  const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);

  await db
    .insert(refreshTokens)
    .values({ id: jti, userId: user.id, expiresAt });

  const refreshToken = await signRefreshToken({
    sub: user.id,
    email: user.email,
    jti,
  });

  return { accessToken, refreshToken, user: serializeUser(user) };
}

export async function register(dto: RegisterInput) {
  const existing = await usersService.findByEmail(dto.email);

  if (existing) {
    throw new ConflictError("User with this email already exists");
  }

  const passwordHash = await bcrypt.hash(dto.password, 10);

  const user = await usersService.createUser({
    email: dto.email,
    passwordHash,
    displayName: dto.displayName,
  });

  await sendWelcomeEmail(user.email, user.displayName);

  return buildAuthResponse(user);
}

export async function login(dto: LoginInput) {
  const user = await usersService.findByEmail(dto.email);

  if (!user) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const matches = await bcrypt.compare(dto.password, user.passwordHash);

  if (!matches) {
    throw new UnauthorizedError("Invalid email or password");
  }

  return buildAuthResponse(user);
}

export async function refresh(refreshToken: string) {
  try {
    const payload = await verifyRefreshToken(refreshToken);

    if (!payload.jti) {
      throw new UnauthorizedError("Invalid refresh token");
    }

    const removed = await db
      .delete(refreshTokens)
      .where(
        and(
          eq(refreshTokens.id, payload.jti),
          eq(refreshTokens.userId, payload.sub),
        ),
      )
      .returning({ id: refreshTokens.id });

    if (removed.length === 0) {
      throw new UnauthorizedError("Invalid refresh token");
    }

    const user = await usersService.findById(payload.sub);

    if (!user) {
      throw new UnauthorizedError("User not found");
    }

    return await buildAuthResponse(user);
  } catch (e) {
    if (e instanceof UnauthorizedError) throw e;
    throw new UnauthorizedError("Invalid refresh token");
  }
}

export async function getProfile(userId: string) {
  const user = await usersService.findById(userId);

  if (!user) {
    throw new UnauthorizedError("User not found");
  }

  return serializeUser(user);
}
