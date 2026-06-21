import { type LocaleContextValue } from "@/shared/lib/i18n/locale-context-value";

export type AuthStep = "credentials" | "existingAccountNotice" | "otp" | "profileName";

export type AuthFormTranslate = LocaleContextValue["t"];
