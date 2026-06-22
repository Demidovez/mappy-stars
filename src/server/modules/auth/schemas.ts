import { z } from "zod";

import { getPersonNamePartIssue, PERSON_NAME_PART_MAX_LENGTH } from "@/shared/lib/person-name";

function refinePersonNamePart(value: string, ctx: z.RefinementCtx, path: Array<number | string>) {
  const issue = getPersonNamePartIssue(value);

  if (issue) {
    ctx.addIssue({ code: "custom", message: issue, path });
  }
}

export const refreshSchema = z
  .object({
    refreshToken: z.string().optional(),
  })
  .strict();

export const otpSendSchema = z
  .object({
    email: z
      .string()
      .email()
      .transform((value) => value.trim().toLowerCase()),
    userId: z.string().trim().min(1).max(36).optional(),
  })
  .strict();

export const otpVerifySchema = z
  .object({
    accountExistedAtSend: z.boolean().optional(),
    firstName: z.string().trim().max(64).optional(),
    intent: z.enum(["login", "register"]),
    lastName: z.string().trim().max(64).optional(),
    otp: z
      .string()
      .trim()
      .regex(/^\d{6}$/),
    userId: z.string().trim().min(1).max(36),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.intent !== "register") {
      return;
    }

    refinePersonNamePart(data.firstName ?? "", ctx, ["firstName"]);
    refinePersonNamePart(data.lastName ?? "", ctx, ["lastName"]);
  });

export const profileNameSchema = z
  .object({
    firstName: z.string().trim().max(PERSON_NAME_PART_MAX_LENGTH),
    lastName: z.string().trim().max(PERSON_NAME_PART_MAX_LENGTH),
  })
  .strict()
  .superRefine((data, ctx) => {
    refinePersonNamePart(data.firstName, ctx, ["firstName"]);
    refinePersonNamePart(data.lastName, ctx, ["lastName"]);
  });

export type OtpSendInput = z.infer<typeof otpSendSchema>;
export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;
export type ProfileNameInput = z.infer<typeof profileNameSchema>;
