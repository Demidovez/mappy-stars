import { z } from "zod";

export const registerSchema = z
  .object({
    email: z
      .string()
      .email()
      .transform((value) => value.trim().toLowerCase()),
    password: z.string().min(8),
    displayName: z.string().optional(),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z
      .string()
      .email()
      .transform((value) => value.trim().toLowerCase()),
    password: z.string().min(8),
  })
  .strict();

export const refreshSchema = z
  .object({
    refreshToken: z.string().optional(),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export const verifyEmailSchema = z
  .object({
    secret: z.string().trim().min(1).max(256),
    userId: z.string().trim().min(1).max(36),
  })
  .strict();

export const resendVerificationSchema = loginSchema;

export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;
